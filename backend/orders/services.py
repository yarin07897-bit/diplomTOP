"""Логика заказа: резерв запчастей, заявки на закупку, смена статусов."""
from django.db import transaction
from rest_framework.exceptions import ValidationError

from warehouse.models import Part

from .models import OrderEvent, OrderItem, PurchaseRequest

# до этих статусов заказ ещё можно отменить
CAN_CANCEL = ["new", "diagnostics", "awaiting_quote", "client_approval", "purchasing", "parts_received"]


def error(text):
    raise ValidationError({"detail": text})


def add_event(order, user, comment=""):
    OrderEvent.objects.create(order=order, author=user, status=order.status, comment=comment)


def set_status(order, status, user, comment=""):
    order.status = status
    order.save()
    add_event(order, user, comment)


def release_reservations(order):
    """Снимает резерв заказа и удаляет заявки, которые ещё не заказаны."""
    for item in order.items.all():
        item.part.reserved -= item.reserved
        item.part.save()
        item.reserved = 0
        item.save()
    order.requests.filter(status__in=["new", "quoted"]).delete()


@transaction.atomic
def delete_order(order):
    release_reservations(order)
    order.delete()


@transaction.atomic
def diagnose(order, user, items, labor_cost, repair_days):
    """Сохраняет диагностику: что есть на складе — резервирует, на остальное создаёт заявки."""
    if order.status != "diagnostics":
        error("Диагностику можно внести только в статусе «На диагностике».")
    need_purchase = False
    for line in items:
        part = Part.objects.get(pk=line["part"].pk)  # берём заново, чтобы остаток был актуальным
        quantity = line["quantity"]
        take = min(quantity, part.available)
        part.reserved += take
        part.save()
        OrderItem.objects.create(order=order, part=part, quantity=quantity, reserved=take)
        if take < quantity:
            PurchaseRequest.objects.create(order=order, part=part, quantity=quantity - take)
            need_purchase = True
    order.labor_cost = labor_cost
    order.repair_days = repair_days
    new_status = "awaiting_quote" if need_purchase else "client_approval"
    set_status(order, new_status, user, "Диагностика сохранена")


@transaction.atomic
def advance_request(pr, user, status, delivery_days=None):
    """Заявка проходит статусы: new -> quoted -> ordered -> received."""
    order = pr.order  # у ручной заявки на пополнение склада заказа нет
    steps = {"new": "quoted", "quoted": "ordered", "ordered": "received"}
    if steps.get(pr.status) != status:
        error("Так менять статус заявки нельзя.")

    if status == "quoted":
        if delivery_days is None:
            error("Укажите срок доставки.")
        if order and order.status != "awaiting_quote":
            error("Заказ не ожидает оценки.")
        pr.delivery_days = delivery_days
    if status == "ordered" and order and order.status != "purchasing":
        error("Клиент ещё не согласовал заказ.")
    pr.status = status
    pr.save()

    if order is None:
        if status == "received":
            pr.part.quantity += pr.quantity
            pr.part.save()
        return

    requests = order.requests.all()
    if status == "quoted" and not requests.exclude(status="quoted").exists():
        # оценены все заявки заказа: срок доставки = самый долгий
        order.delivery_days = max(r.delivery_days for r in requests)
        set_status(order, "client_approval", user, "Срок доставки оценён")

    if status == "received":
        part = pr.part
        part.quantity += pr.quantity
        if order.status != "cancelled":  # для отменённого заказа резерв не нужен
            left = pr.quantity
            for item in order.items.filter(part=part):
                add = min(item.quantity - item.reserved, left)
                item.reserved += add
                item.save()
                left -= add
            part.reserved += pr.quantity - left
        part.save()
        if order.status == "purchasing" and not requests.exclude(status="received").exists():
            set_status(order, "parts_received", user, "Компоненты получены")


@transaction.atomic
def change_status(order, user, action, progress=None, status=None, comment=""):
    s = order.status

    def need_status(*allowed):
        if s not in allowed:
            error(f"Это действие недоступно в статусе «{order.get_status_display()}».")

    if action == "start_diagnosis":
        need_status("new")
        if not order.engineer:
            error("Сначала назначьте инженера.")
        set_status(order, "diagnostics", user, "Диагностика начата")

    elif action == "agree":
        need_status("client_approval")
        new_status = "purchasing" if order.requests.exists() else "parts_received"
        set_status(order, new_status, user, comment or "Клиент согласен")

    elif action == "refuse":
        need_status("client_approval")
        release_reservations(order)
        set_status(order, "cancelled", user, comment or "Клиент отказался")

    elif action == "start_repair":
        need_status("parts_received")
        items = list(order.items.all())
        for item in items:
            if item.reserved < item.quantity:
                error("Не все компоненты получены.")
        for item in items:  # списываем резерв со склада
            item.part.quantity -= item.reserved
            item.part.reserved -= item.reserved
            item.part.save()
            item.reserved = 0
            item.save()
        set_status(order, "in_repair", user, "Ремонт начат, компоненты списаны со склада")

    elif action == "progress":
        need_status("in_repair")
        if progress is None:
            error("Укажите процент готовности.")
        order.progress = progress
        order.save()
        add_event(order, user, f"Готовность {progress}%. {comment}")

    elif action == "ready":
        need_status("in_repair")
        order.progress = 100
        set_status(order, "ready", user, "Ремонт завершён")

    elif action == "issue":
        need_status("ready")
        set_status(order, "issued", user, "Устройство выдано клиенту")

    elif action == "cancel":
        need_status(*CAN_CANCEL)
        release_reservations(order)
        set_status(order, "cancelled", user, comment or "Заказ отменён")

    elif action == "set":  # принудительная смена статуса (админ)
        if not status:
            error("Укажите статус.")
        if status == "cancelled":
            release_reservations(order)
        set_status(order, status, user, "Статус изменён администратором")
