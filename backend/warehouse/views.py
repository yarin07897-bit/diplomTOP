from django.db.models import ProtectedError
from rest_framework import serializers, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import RolePermission

from .models import Part


class PartSerializer(serializers.ModelSerializer):
    available = serializers.IntegerField(read_only=True)

    class Meta:
        model = Part
        fields = ["id", "name", "category", "price", "quantity", "reserved", "available"]
        read_only_fields = ["reserved"]


class PartViewSet(viewsets.ModelViewSet):
    queryset = Part.objects.order_by("name")
    serializer_class = PartSerializer
    permission_classes = [IsAuthenticated, RolePermission]
    search_fields = ["name", "category"]

    def get_roles(self):
        # смотреть каталог могут все, менять — только товаровед (и админ)
        if self.action in ["list", "retrieve"]:
            return ["manager", "engineer", "storekeeper"]
        return ["storekeeper"]

    def perform_destroy(self, instance):
        try:
            instance.delete()
        except ProtectedError:
            raise ValidationError({"detail": "Запчасть используется в заказах, удалить её нельзя."})
