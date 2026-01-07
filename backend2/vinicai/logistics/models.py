from django.db import models
from django.contrib.auth import get_user_model
from inventory.models import Order
import uuid

User = get_user_model()

class Driver(models.Model):
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    license_number = models.CharField(max_length=50)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class Vehicle(models.Model):
    VEHICLE_TYPES = [
        ('truck', 'Truck'),
        ('van', 'Van'),
        ('cold-truck', 'Cold Truck'),
    ]
    
    name = models.CharField(max_length=100)
    vehicle_type = models.CharField(max_length=20, choices=VEHICLE_TYPES)
    capacity = models.IntegerField()
    is_available = models.BooleanField(default=True)
    cost_per_km = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.get_vehicle_type_display()})"

class Shipment(models.Model):
    STATUS_CHOICES = [
        ('CREATED', 'Created'),
        ('IN_TRANSIT', 'In Transit'),
        ('DELIVERED', 'Delivered'),
        ('CANCELLED', 'Cancelled'),
    ]
    
    PRIORITY_CHOICES = [
        ('normal', 'Normal'),
        ('urgent', 'Urgent'),
        ('high-value', 'High-Value Wine'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE)
    tracking_number = models.CharField(max_length=20, unique=True, blank=True)
    warehouse_location = models.CharField(max_length=200)
    destination_address = models.TextField()
    vehicle_type = models.CharField(max_length=20, choices=Vehicle.VEHICLE_TYPES)
    driver = models.ForeignKey(Driver, on_delete=models.SET_NULL, null=True, blank=True)
    planned_departure = models.DateTimeField()
    estimated_arrival = models.DateTimeField()
    delivery_priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='normal')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='CREATED')
    current_location = models.CharField(max_length=200, blank=True)
    progress = models.IntegerField(default=0)
    real_time_tracking = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.tracking_number:
            import time
            self.tracking_number = f'TRK{int(time.time() * 1000) % 1000000}'
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Shipment {self.tracking_number} - Order #{self.order.id}"

    @property
    def driver_name(self):
        return self.driver.name if self.driver else None

    @property
    def order_id(self):
        return self.order.id

class TrackingUpdate(models.Model):
    shipment = models.ForeignKey(Shipment, on_delete=models.CASCADE, related_name='tracking_updates')
    status = models.CharField(max_length=50)
    location = models.CharField(max_length=200)
    message = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.shipment.tracking_number} - {self.message}"

class SupplierDelivery(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('IN_TRANSIT', 'In Transit'),
        ('DELIVERED', 'Delivered'),
        ('WELL_DONE', 'Well Done'),
        ('DELAYED', 'Delayed'),
    ]
    
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='supplier_deliveries')
    supplier_name = models.CharField(max_length=200)
    tracking_number = models.CharField(max_length=50, unique=True)
    expected_delivery_date = models.DateTimeField()
    actual_delivery_date = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='medium')
    current_location = models.CharField(max_length=200, blank=True)
    delivery_notes = models.TextField(blank=True)
    temperature_controlled = models.BooleanField(default=False)
    estimated_arrival = models.DateTimeField(null=True, blank=True)
    delay_reason = models.TextField(blank=True)
    # AI tracking fields
    ai_estimated_hours = models.FloatField(null=True, blank=True, help_text="AI estimated delivery time in hours")
    shipment_created_at = models.DateTimeField(null=True, blank=True, help_text="Exact time shipment was created")
    ai_deadline = models.DateTimeField(null=True, blank=True, help_text="AI calculated delivery deadline")
    completion_time = models.DateTimeField(null=True, blank=True, help_text="Actual completion time")
    time_difference_hours = models.FloatField(null=True, blank=True, help_text="Difference from AI estimate (negative = early)")
    alert_sent = models.BooleanField(default=False, help_text="Alert sent for >2h delay")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Delivery {self.tracking_number} from {self.supplier_name}"

    @property
    def is_delayed(self):
        from django.utils import timezone
        if self.status not in ['DELIVERED', 'CANCELLED'] and self.expected_delivery_date:
            expected_date = self.expected_delivery_date
            if isinstance(expected_date, str):
                expected_date = timezone.datetime.fromisoformat(expected_date.replace('Z', '+00:00'))
            if timezone.is_naive(expected_date):
                expected_date = timezone.make_aware(expected_date)
            return timezone.now() > expected_date
        return False

    @property
    def delay_hours(self):
        from django.utils import timezone
        if self.is_delayed:
            expected_date = self.expected_delivery_date
            if isinstance(expected_date, str):
                expected_date = timezone.datetime.fromisoformat(expected_date.replace('Z', '+00:00'))
            if timezone.is_naive(expected_date):
                expected_date = timezone.make_aware(expected_date)
            return int((timezone.now() - expected_date).total_seconds() / 3600)
        return 0
    
    @property
    def ai_progress_status(self):
        """Get AI-based progress status with precise timing"""
        from django.utils import timezone
        if not self.ai_deadline or not self.shipment_created_at:
            return {'status': 'unknown', 'message': 'No AI tracking data'}
        
        now = timezone.now()
        elapsed_hours = (now - self.shipment_created_at).total_seconds() / 3600
        
        if self.status == 'WELL_DONE' and self.completion_time:
            # Calculate early/late completion
            completion_hours = (self.completion_time - self.shipment_created_at).total_seconds() / 3600
            difference = completion_hours - self.ai_estimated_hours
            
            if difference < 0:
                return {
                    'status': 'completed_early',
                    'message': f'Completed {abs(difference):.1f}h early! 🎉',
                    'difference_hours': difference
                }
            else:
                return {
                    'status': 'completed_late', 
                    'message': f'Completed {difference:.1f}h late',
                    'difference_hours': difference
                }
        
        # Check for delays (>2h past AI estimate)
        if elapsed_hours > (self.ai_estimated_hours + 2):
            delay_hours = elapsed_hours - self.ai_estimated_hours
            return {
                'status': 'delayed',
                'message': f'🚨 {delay_hours:.1f}h over AI estimate!',
                'delay_hours': delay_hours
            }
        
        # Normal progress
        progress_percent = min(100, (elapsed_hours / self.ai_estimated_hours) * 100)
        remaining_hours = max(0, self.ai_estimated_hours - elapsed_hours)
        
        return {
            'status': 'on_track',
            'message': f'{progress_percent:.0f}% complete, {remaining_hours:.1f}h remaining',
            'progress_percent': progress_percent,
            'remaining_hours': remaining_hours
        }

class DeliveryUpdate(models.Model):
    delivery = models.ForeignKey(SupplierDelivery, on_delete=models.CASCADE, related_name='updates')
    status = models.CharField(max_length=50)
    location = models.CharField(max_length=200)
    message = models.TextField()
    temperature = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    humidity = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.delivery.tracking_number} - {self.message}"