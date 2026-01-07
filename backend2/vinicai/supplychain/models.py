from django.db import models
from django.conf import settings
from inventory.models import Supplier, WineProduct

class DistributionCenter(models.Model):
    name = models.CharField(max_length=100)
    location = models.CharField(max_length=100)
    capacity = models.PositiveIntegerField()  # Number of cases

class DeliveryRoute(models.Model):
    STATUS_CHOICES = [
        ('PL', 'Planned'),
        ('IP', 'In Progress'),
        ('CO', 'Completed'),
        ('DE', 'Delayed'),
    ]
    
    origin = models.ForeignKey(DistributionCenter, on_delete=models.CASCADE, related_name='outgoing_routes')
    destination = models.CharField(max_length=100)  # Retailer location
    distance_km = models.FloatField()
    estimated_duration_mins = models.PositiveIntegerField()
    scheduled_departure = models.DateTimeField()
    scheduled_arrival = models.DateTimeField()
    status = models.CharField(max_length=2, choices=STATUS_CHOICES, default='PL')
    assigned_driver = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    temperature_control = models.BooleanField(default=False)

class Shipment(models.Model):
    route = models.ForeignKey(DeliveryRoute, on_delete=models.CASCADE, related_name='shipments')
    product = models.ForeignKey(WineProduct, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField()
    tracking_number = models.CharField(max_length=50, unique=True)
    actual_departure = models.DateTimeField(null=True, blank=True)
    actual_arrival = models.DateTimeField(null=True, blank=True)
    temperature_readings = models.JSONField(default=list)  # [{'time': ..., 'temp': ...}]

class SupplierPerformance(models.Model):
    supplier = models.ForeignKey(Supplier, on_delete=models.CASCADE, related_name='performance_records')
    delivery_date = models.DateField()
    on_time = models.BooleanField()
    quality_rating = models.PositiveSmallIntegerField(choices=[(1, 'Poor'), (2, 'Fair'), (3, 'Good'), (4, 'Excellent')])
    quantity_variance = models.FloatField()  # Percentage difference from ordered
    notes = models.TextField(blank=True)