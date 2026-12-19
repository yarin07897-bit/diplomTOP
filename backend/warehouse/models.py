from django.db import models


class Part(models.Model):
    name = models.CharField(max_length=200)
    category = models.CharField(max_length=100, blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    quantity = models.PositiveIntegerField(default=0)  # остаток на складе
    reserved = models.PositiveIntegerField(default=0)  # зарезервировано под заказы

    @property
    def available(self):
        return max(self.quantity - self.reserved, 0)

    def __str__(self):
        return self.name
