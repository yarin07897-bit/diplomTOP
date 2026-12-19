from django.db import models


class Client(models.Model):
    full_name = models.CharField(max_length=200)
    phone = models.CharField(max_length=32)

    def __str__(self):
        return self.full_name
