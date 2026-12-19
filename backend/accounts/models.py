from django.contrib.auth.models import AbstractUser, UserManager
from django.db import models

ROLES = [
    ("none", "Без роли"),
    ("admin", "Администратор"),
    ("manager", "Менеджер"),
    ("engineer", "Инженер"),
    ("storekeeper", "Товаровед"),
]


class MyUserManager(UserManager):
    def create_superuser(self, username, email=None, password=None, **extra):
        extra.setdefault("role", "admin")
        return super().create_superuser(username, email, password, **extra)


class CustomUser(AbstractUser):
    role = models.CharField(max_length=20, choices=ROLES, default="none")

    objects = MyUserManager()

    @property
    def name(self):
        return self.get_full_name() or self.username
