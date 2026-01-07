from django.db import models
from django.contrib.auth import get_user_model
from inventory.models import WineProduct

User = get_user_model()

class RetailerOrder(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('PROCESSING', 'Processing'),
        ('SHIPPED', 'Shipped'),
        ('DELIVERED', 'Delivered'),
        ('CANCELLED', 'Cancelled'),
    ]
    
    retailer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='retailer_orders')
    product = models.ForeignKey(WineProduct, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField()
    order_date = models.DateTimeField(auto_now_add=True)
    customer_name = models.CharField(max_length=100)
    customer_email = models.EmailField()
    customer_phone = models.CharField(max_length=20, blank=True)
    shipping_address = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    # AI delivery tracking fields
    ai_estimated_delivery_hours = models.FloatField(null=True, blank=True)
    ai_estimated_delivery_time = models.DateTimeField(null=True, blank=True)
    delivery_alert_sent = models.BooleanField(default=False)
    actual_delivery_time = models.DateTimeField(null=True, blank=True)
    # Route optimization fields
    optimized_route = models.JSONField(default=dict, blank=True)
    estimated_delivery_cost = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    vehicle_type = models.CharField(max_length=50, blank=True)
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"Order {self.order_number} - {self.retailer.username}"

    def __str__(self):
        return f"Order #{self.id} - {self.product.name}"