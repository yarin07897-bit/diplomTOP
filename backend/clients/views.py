from django.db.models import ProtectedError
from rest_framework import serializers, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import RolePermission

from .models import Client


class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = ["id", "full_name", "phone"]


class ClientViewSet(viewsets.ModelViewSet):
    queryset = Client.objects.order_by("full_name")
    serializer_class = ClientSerializer
    permission_classes = [IsAuthenticated, RolePermission]
    roles = ["manager"]
    search_fields = ["full_name", "phone"]

    def perform_destroy(self, instance):
        try:
            instance.delete()
        except ProtectedError:
            raise ValidationError({"detail": "У клиента есть заказы, удалить его нельзя."})
