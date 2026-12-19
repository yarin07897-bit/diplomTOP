from rest_framework.permissions import BasePermission


class RolePermission(BasePermission):
    """Админ может всё. Остальным нужна роль из списка roles (или get_roles()) у view."""

    def has_permission(self, request, view):
        role = request.user.role
        if role == "admin":
            return True
        roles = view.get_roles() if hasattr(view, "get_roles") else view.roles
        return role in roles
