from django.urls import include, path
from rest_framework.routers import SimpleRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from accounts.views import LoginSerializer, MeView, RegisterView, UserViewSet
from clients.views import ClientViewSet
from orders.views import OrderViewSet, PurchaseRequestViewSet
from warehouse.views import PartViewSet
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView


class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer


router = SimpleRouter()
router.register("users", UserViewSet, basename="user")
router.register("clients", ClientViewSet, basename="client")
router.register("parts", PartViewSet, basename="part")
router.register("orders", OrderViewSet, basename="order")
router.register("purchase-requests", PurchaseRequestViewSet, basename="purchase-request")

urlpatterns = [
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    path("api/auth/register/", RegisterView.as_view()),
    path("api/auth/token/", LoginView.as_view()),
    path("api/auth/refresh/", TokenRefreshView.as_view()),
    path("api/users/me/", MeView.as_view()),  # раньше роутера, иначе "me" примут за id
    path("api/", include(router.urls)),
]
