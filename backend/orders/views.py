from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.permissions import RolePermission

from . import services
from .models import Order, PurchaseRequest
from .serializers import (DiagnosisSerializer, OrderSerializer, OrderWriteSerializer, RequestSerializer,
                          RequestStepSerializer, StatusSerializer)

# какие роли могут выполнять действия через POST /orders/{id}/status/ (админ может всё)
STATUS_ROLES = {
    "start_diagnosis": ["engineer"],
    "agree": ["manager"],
    "refuse": ["manager"],
    "start_repair": ["engineer"],
    "progress": ["engineer"],
    "ready": ["engineer"],
    "issue": ["manager"],
    "cancel": ["manager"],
    "set": [],
}


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated, RolePermission]
    search_fields = ["model", "serial_number", "client__full_name", "client__phone"]

    def get_roles(self):
        if self.action == "destroy":
            return []  # удалять заказ может только админ
        if self.action in ["create", "update", "partial_update"]:
            return ["manager"]
        if self.action == "diagnosis":
            return ["engineer"]
        return ["manager", "engineer"]

    def get_queryset(self):
        orders = Order.objects.order_by("-id")
        user = self.request.user
        if user.role == "engineer":  # инженер видит только свои заказы
            orders = orders.filter(engineer=user)
        status = self.request.query_params.get("status")
        if status:
            orders = orders.filter(status=status)
        engineer = self.request.query_params.get("engineer")
        if engineer:
            orders = orders.filter(engineer_id=engineer)
        return orders

    def create(self, request, *args, **kwargs):
        serializer = OrderWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        services.add_event(order, request.user, "Заказ принят")
        return Response(OrderSerializer(order).data, status=201)

    def update(self, request, *args, **kwargs):
        order = self.get_object()
        old_engineer = order.engineer
        serializer = OrderWriteSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        if order.engineer and order.engineer != old_engineer:
            services.add_event(order, request.user, f"Назначен инженер: {order.engineer.name}")
        return Response(OrderSerializer(order).data)

    def perform_destroy(self, instance):
        services.delete_order(instance)

    @action(detail=True, methods=["post"])
    def diagnosis(self, request, pk=None):
        order = self.get_object()
        serializer = DiagnosisSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        services.diagnose(order, request.user, data.get("items", []), data["labor_cost"], data["repair_days"])
        return Response(OrderSerializer(self.get_object()).data)

    @action(detail=True, methods=["post"], url_path="status")
    def change_status(self, request, pk=None):
        order = self.get_object()
        serializer = StatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        role = request.user.role
        if role != "admin" and role not in STATUS_ROLES[data["action"]]:
            raise PermissionDenied("У вас нет прав для этого действия.")
        services.change_status(order, request.user, data["action"], data.get("progress"), data.get("status"),
                               data["comment"])
        return Response(OrderSerializer(self.get_object()).data)


class PurchaseRequestViewSet(viewsets.ModelViewSet):
    """Заявки на закупку: список, создание вручную (пополнение склада) и смена статуса (PATCH)."""

    serializer_class = RequestSerializer
    permission_classes = [IsAuthenticated, RolePermission]
    roles = ["storekeeper"]
    http_method_names = ["get", "post", "patch"]

    def get_queryset(self):
        requests = PurchaseRequest.objects.order_by("-id")
        status = self.request.query_params.get("status")
        if status:
            requests = requests.filter(status=status)
        return requests

    def partial_update(self, request, pk=None):
        pr = self.get_object()
        serializer = RequestStepSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        services.advance_request(pr, request.user, data["status"], data.get("delivery_days"))
        return Response(RequestSerializer(self.get_object()).data)
