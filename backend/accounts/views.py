from django.contrib.auth import get_user_model
from rest_framework import serializers, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.generics import CreateAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .permissions import RolePermission

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    name = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "name", "role", "is_active"]
        read_only_fields = ["username"]


class RegisterSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["username", "password", "first_name", "last_name"]
        extra_kwargs = {"password": {"write_only": True, "min_length": 6}}

    def create(self, validated_data):
        # роль по умолчанию "none", её потом назначает админ
        return User.objects.create_user(**validated_data)


class LoginSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data  # фронтенду нужна роль
        return data


class RegisterView(CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class MeView(APIView):
    """Текущий пользователь. Роль читается из базы, поэтому изменение прав видно сразу."""

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class UserViewSet(viewsets.ModelViewSet):
    """Сотрудники: админ меняет роль, блокирует и удаляет. Менеджеру доступен только список инженеров."""

    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated, RolePermission]
    http_method_names = ["get", "patch", "delete"]
    search_fields = ["username", "first_name", "last_name"]

    def get_roles(self):
        return ["manager"] if self.action == "list" else []

    def get_queryset(self):
        if self.request.user.role == "manager":
            return User.objects.filter(role="engineer", is_active=True)
        return User.objects.order_by("id")

    def perform_update(self, serializer):
        if serializer.instance == self.request.user:
            raise ValidationError({"detail": "Нельзя менять свою роль и блокировать себя."})
        serializer.save()

    def perform_destroy(self, instance):
        if instance == self.request.user:
            raise ValidationError({"detail": "Нельзя удалить самого себя."})
        instance.delete()
