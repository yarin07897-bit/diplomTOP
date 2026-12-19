from decimal import Decimal

from django.conf import settings
from django.db import models

STATUSES = [
    ("new", "Принят"),
    ("diagnostics", "На диагностике"),
    ("awaiting_quote", "Ожидает оценки закупки"),
    ("client_approval", "Согласование с клиентом"),
    ("purchasing", "Закупка компонентов"),
    ("parts_received", "Компоненты получены"),
    ("in_repair", "В ремонте"),
    ("ready", "Готов к выдаче"),
    ("issued", "Выдан клиенту"),
    ("cancelled", "Отменён"),
]

REQUEST_STATUSES = [
    ("new", "Новая"),
    ("quoted", "Оценена"),
    ("ordered", "Заказана"),
    ("received", "Получена"),
]


class Order(models.Model):
    client = models.ForeignKey("clients.Client", on_delete=models.PROTECT, related_name="orders")
    engineer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
                                 related_name="engineer_orders")
    device_type = models.CharField(max_length=50)
    model = models.CharField(max_length=100)  # бренд и модель одной строкой
    serial_number = models.CharField(max_length=100, blank=True)
    problem = models.TextField()
    status = models.CharField(max_length=20, choices=STATUSES, default="new")
    labor_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    repair_days = models.PositiveIntegerField(default=0)
    delivery_days = models.PositiveIntegerField(default=0)
    progress = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def parts_cost(self):
        return sum((i.part.price * i.quantity for i in self.items.all()), Decimal("0"))

    @property
    def total_cost(self):
        return self.labor_cost + self.parts_cost

    @property
    def total_days(self):
        return self.repair_days + self.delivery_days


class OrderItem(models.Model):
    """Компонент, нужный для ремонта (результат диагностики)."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    part = models.ForeignKey("warehouse.Part", on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField()
    reserved = models.PositiveIntegerField(default=0)  # сколько уже зарезервировано


class PurchaseRequest(models.Model):
    """Заявка на закупку запчасти (одна строка = одна запчасть).

    Без заказа (order пустое) — ручная заявка на пополнение склада."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="requests", null=True, blank=True)
    part = models.ForeignKey("warehouse.Part", on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField()
    status = models.CharField(max_length=20, choices=REQUEST_STATUSES, default="new")
    delivery_days = models.PositiveIntegerField(default=0)


class OrderEvent(models.Model):
    """История заказа: каждая смена статуса и обновление прогресса."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="events")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    status = models.CharField(max_length=20, choices=STATUSES)
    comment = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
