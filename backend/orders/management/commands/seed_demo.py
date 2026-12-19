"""Заполняет базу демонстрационными данными: сотрудники по ролям, запчасти, клиенты, заказы на разных стадиях.

Запуск:   python manage.py seed_demo
Повторно: python manage.py seed_demo --clear   (удалит клиентов, заказы, заявки и запчасти, сотрудников не трогает)

Заказы создаются через те же функции (orders/services.py), что и в приложении, поэтому
резервы на складе, заявки на закупку и история получаются настоящими."""
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from clients.models import Client
from orders import services
from orders.models import Order, PurchaseRequest
from warehouse.models import Part

PASSWORD = "demo12345"

# (логин, имя, фамилия, роль): по одному сотруднику на роль
USERS = [
    ("demo_admin", "Андрей", "Администраторов", "admin"),
    ("demo_manager", "Мария", "Орлова", "manager"),
    ("demo_engineer", "Сергей", "Волков", "engineer"),
    ("demo_storekeeper", "Ольга", "Лебедева", "storekeeper"),
]

# (название, категория, цена, остаток на складе)
PARTS = [
    ("Дисплей iPhone 12", "Дисплеи", "8500.00", 5),
    ("Аккумулятор iPhone 12", "Аккумуляторы", "2200.00", 12),
    ("Дисплей Samsung Galaxy S21", "Дисплеи", "9100.00", 0),      # нет в наличии
    ("Аккумулятор Samsung Galaxy S21", "Аккумуляторы", "1900.00", 8),
    ("Разъём USB-C", "Разъёмы", "650.00", 25),
    ("Динамик смартфона", "Звук", "700.00", 15),
    ("Оперативная память DDR4 8 ГБ", "Память", "2800.00", 6),
    ("SSD 512 ГБ NVMe", "Накопители", "4300.00", 4),
    ("Матрица ноутбука 15.6\"", "Дисплеи", "6200.00", 2),
    ("Клавиатура ноутбука", "Клавиатуры", "1800.00", 0),            # нет в наличии
    ("Кулер охлаждения ноутбука", "Охлаждение", "1100.00", 7),
    ("Блок питания ноутбука 65 Вт", "Питание", "2400.00", 3),
    ("Термопаста", "Расходники", "250.00", 40),
]

CLIENTS = [
    ("Смирнова Анна Викторовна", "+7 911 222-33-44"),
    ("Кузнецов Дмитрий Олегович", "+7 922 333-44-55"),
    ("Петрова Елена Андреевна", "+7 933 444-55-66"),
    ("Соколов Андрей Игоревич", "+7 944 555-66-77"),
    ("Иванов Пётр Сергеевич", "+7 900 111-22-33"),
    ("Морозова Ирина Павловна", "+7 955 666-77-88"),  # клиент без заказов
]


class Command(BaseCommand):
    help = "Заполняет базу демонстрационными данными"

    def add_arguments(self, parser):
        parser.add_argument("--clear", action="store_true", help="сначала удалить клиентов, заказы, заявки и запчасти")

    @transaction.atomic
    def handle(self, *args, **options):
        if options["clear"]:
            PurchaseRequest.objects.all().delete()  # в том числе заявки без заказа
            Order.objects.all().delete()
            Client.objects.all().delete()
            Part.objects.all().delete()
            self.stdout.write("Старые клиенты, заказы, заявки и запчасти удалены")
        elif Order.objects.exists() or Part.objects.exists() or Client.objects.exists():
            self.stdout.write(self.style.WARNING(
                "В базе уже есть клиенты, запчасти или заказы, ничего не создано. "
                "Чтобы загрузить демо-данные заново, выполните: python manage.py seed_demo --clear"))
            return

        users = self.create_users()
        parts = {name: Part.objects.create(name=name, category=cat, price=Decimal(price), quantity=qty)
                 for name, cat, price, qty in PARTS}
        clients = [Client.objects.create(full_name=name, phone=phone) for name, phone in CLIENTS]

        self.create_orders(users, parts, clients)
        self.print_summary()

    def create_users(self):
        User = get_user_model()
        users = {}
        for username, first, last, role in USERS:
            user = User.objects.filter(username=username).first()
            if user is None:
                user = User.objects.create_user(username, password=PASSWORD, first_name=first, last_name=last, role=role)
            users[role] = user
        return users

    def create_orders(self, users, parts, clients):
        manager, engineer, keeper = users["manager"], users["engineer"], users["storekeeper"]

        def new_order(client, device_type, model, serial, problem):
            order = Order.objects.create(client=client, engineer=engineer, device_type=device_type, model=model,
                                         serial_number=serial, problem=problem)
            services.add_event(order, manager, "Заказ принят")
            services.add_event(order, manager, f"Назначен инженер: {engineer.name}")
            return order

        def action(order, user, name, **kwargs):
            order.refresh_from_db()  # заказ мог измениться внутри services
            services.change_status(order, user, name, **kwargs)

        def diagnose(order, items, labor, days):
            action(order, engineer, "start_diagnosis")
            order.refresh_from_db()
            services.diagnose(order, engineer, [{"part": parts[name], "quantity": q} for name, q in items],
                              Decimal(labor), days)

        # 1. Принят: инженер ещё не брал в работу
        new_order(clients[0], "Планшет", "Apple iPad Air 4", "DMPFH2LLMQ12", "Быстро разряжается, нужна проверка")

        # 2. Ожидает оценки закупки: клавиатуры нет на складе, создана заявка (видна товароведу)
        order = new_order(clients[1], "Ноутбук", "Lenovo IdeaPad 3", "PF2XK71D", "Не работают клавиши, шумит и греется")
        diagnose(order, [("Клавиатура ноутбука", 1), ("Термопаста", 1)], "1500.00", 2)

        # 3. Согласование с клиентом: всё есть на складе, ждёт решения менеджера
        order = new_order(clients[2], "Смартфон", "Apple iPhone 12", "356938035643809", "Разбит экран, плохо держит заряд")
        diagnose(order, [("Дисплей iPhone 12", 1), ("Аккумулятор iPhone 12", 1)], "2500.00", 2)

        # 4. Закупка компонентов: дисплея нет, клиент согласился, заявка заказана у поставщика
        order = new_order(clients[3], "Смартфон", "Samsung Galaxy S21", "R58N30ABCDE", "Разбит дисплей")
        diagnose(order, [("Дисплей Samsung Galaxy S21", 1), ("Аккумулятор Samsung Galaxy S21", 1)], "2000.00", 1)
        order.refresh_from_db()
        pr = order.requests.get()
        services.advance_request(pr, keeper, "quoted", delivery_days=3)
        action(order, manager, "agree")
        services.advance_request(PurchaseRequest.objects.get(pk=pr.pk), keeper, "ordered")

        # 5. В ремонте: компоненты списаны, готовность 60%
        order = new_order(clients[4], "Ноутбук", "ASUS VivoBook 15", "L9N0CV123456", "Тормозит, не хватает памяти")
        diagnose(order, [("Оперативная память DDR4 8 ГБ", 1), ("SSD 512 ГБ NVMe", 1)], "1800.00", 1)
        action(order, manager, "agree")
        action(order, engineer, "start_repair")
        action(order, engineer, "progress", progress=60, comment="Установлена память, переносим систему на SSD")

        # Ручная заявка на пополнение склада (без заказа), видна товароведу
        PurchaseRequest.objects.create(part=parts["Кулер охлаждения ноутбука"], quantity=10)

    def print_summary(self):
        self.stdout.write(self.style.SUCCESS("Демо-данные созданы"))
        self.stdout.write(f"Запчастей: {Part.objects.count()}, клиентов: {Client.objects.count()}, "
                          f"заказов: {Order.objects.count()}, заявок на закупку: {PurchaseRequest.objects.count()}")
        for order in Order.objects.order_by("id"):
            self.stdout.write(f"  Заказ №{order.id}: {order.model} — {order.get_status_display()}")
        self.stdout.write(f"\nСотрудники (пароль у всех: {PASSWORD}):")
        for username, first, last, role in USERS:
            self.stdout.write(f"  {username:18} {first} {last} ({role})")
