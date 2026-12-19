from django.contrib.auth import get_user_model
from rest_framework import serializers

from clients.views import ClientSerializer
from warehouse.models import Part

from .models import STATUSES, Order, OrderEvent, OrderItem, PurchaseRequest

User = get_user_model()


class ItemSerializer(serializers.ModelSerializer):
    part_name = serializers.CharField(source="part.name", read_only=True)
    price = serializers.DecimalField(source="part.price", max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "part_name", "price", "quantity", "reserved"]


class RequestSerializer(serializers.ModelSerializer):
    part_name = serializers.CharField(source="part.name", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    device = serializers.SerializerMethodField()
    order_status = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseRequest
        fields = ["id", "order", "device", "order_status", "part", "part_name", "quantity", "status",
                  "status_display", "delivery_days"]
        # при создании вручную передаются только part и quantity
        read_only_fields = ["order", "status", "delivery_days"]
        extra_kwargs = {"quantity": {"min_value": 1}}

    def get_device(self, obj):
        return obj.order.model if obj.order else ""

    def get_order_status(self, obj):
        return obj.order.status if obj.order else ""


class EventSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = OrderEvent
        fields = ["id", "status_display", "comment", "author", "created_at"]

    def get_author(self, obj):
        return obj.author.name if obj.author else "Система"


class OrderSerializer(serializers.ModelSerializer):
    """Заказ для чтения (и в списке, и в карточке)."""

    client = ClientSerializer(read_only=True)
    engineer = serializers.SerializerMethodField()
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    parts_cost = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    total_cost = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    total_days = serializers.IntegerField(read_only=True)
    items = ItemSerializer(many=True, read_only=True)
    requests = RequestSerializer(many=True, read_only=True)
    events = EventSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = ["id", "client", "engineer", "device_type", "model", "serial_number", "problem", "status",
                  "status_display", "labor_cost", "repair_days", "delivery_days", "progress", "parts_cost",
                  "total_cost", "total_days", "created_at", "items", "requests", "events"]

    def get_engineer(self, obj):
        if obj.engineer:
            return {"id": obj.engineer.id, "name": obj.engineer.name}
        return None


class OrderWriteSerializer(serializers.ModelSerializer):
    """Приём заказа и редактирование (в том числе назначение инженера)."""

    engineer = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role="engineer", is_active=True), required=False, allow_null=True)

    class Meta:
        model = Order
        fields = ["client", "engineer", "device_type", "model", "serial_number", "problem"]


# ---- входные данные для действий ----

class DiagnosisItemSerializer(serializers.Serializer):
    part = serializers.PrimaryKeyRelatedField(queryset=Part.objects.all())
    quantity = serializers.IntegerField(min_value=1)


class DiagnosisSerializer(serializers.Serializer):
    items = DiagnosisItemSerializer(many=True, required=False)
    labor_cost = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0)
    repair_days = serializers.IntegerField(min_value=0)


class StatusSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=["start_diagnosis", "agree", "refuse", "start_repair", "progress",
                                              "ready", "issue", "cancel", "set"])
    progress = serializers.IntegerField(min_value=0, max_value=100, required=False)
    status = serializers.ChoiceField(choices=STATUSES, required=False)
    comment = serializers.CharField(required=False, allow_blank=True, default="")


class RequestStepSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=["quoted", "ordered", "received"])
    delivery_days = serializers.IntegerField(min_value=0, required=False)
