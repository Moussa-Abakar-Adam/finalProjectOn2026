from django.db import models
from django.core.exceptions import ValidationError
from production.models import FermentationBatch
from django.db.models import Q
from datetime import date, timedelta

class Supplier(models.Model):
    name = models.CharField(max_length=100)
    contact_person = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    address = models.TextField()
    reliability_score = models.FloatField(default=0.0)
    delivery_time = models.PositiveIntegerField(default=7)  # days
    
    def __str__(self):
        return self.name

class RawMaterialType(models.Model):
    name = models.CharField(max_length=50, unique=True)
    unit = models.CharField(max_length=20)
    shelf_life = models.PositiveIntegerField(default=365)
    
    def __str__(self):
        return f"{self.name} ({self.unit})"

class Location(models.Model):
    name = models.CharField(max_length=100)
    address = models.TextField()
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    is_supplier = models.BooleanField(default=False)
    is_customer = models.BooleanField(default=False)
    region = models.CharField(max_length=50, default='Kigali')
    
    def __str__(self):
        return self.name
    
    def save(self, *args, **kwargs):
        # Auto-geocode if address is provided but no coordinates
        from inventory.utils.geocoding import geocoding_service
        if self.address and (self.latitude is None or self.longitude is None):
            coordinates = geocoding_service.geocode_address(self.address)
            if coordinates:
                self.latitude = coordinates[1]  # latitude is y
                self.longitude = coordinates[0]  # longitude is x
        super().save(*args, **kwargs)
    
    @property
    def coordinates(self):
        """Return coordinates as a tuple if both are available"""
        if self.latitude is not None and self.longitude is not None:
            return (self.longitude, self.latitude)
        return None
    
    def distance_to(self, other_location):
        """Calculate distance to another location"""
        from inventory.utils.geocoding import geocoding_service
        
        # Check if both locations have coordinates
        if (self.longitude is None or self.latitude is None or 
            other_location.longitude is None or other_location.latitude is None):
            return None
        
        # Create coordinate tuples
        coord1 = (self.longitude, self.latitude)
        coord2 = (other_location.longitude, other_location.latitude)
        
        return geocoding_service.calculate_distance(coord1, coord2)

class Vehicle(models.Model):
    VEHICLE_TYPES = [
        (0, 'Small Van'),
        (1, 'Medium Truck'),
        (2, 'Large Truck'),
    ]
    
    name = models.CharField(max_length=50)
    type = models.IntegerField(choices=VEHICLE_TYPES)
    capacity = models.PositiveIntegerField(help_text="Capacity in units")
    cost_per_km = models.DecimalField(max_digits=8, decimal_places=2)
    is_available = models.BooleanField(default=True)
    
    def __str__(self):
        return f"{self.name} ({self.get_type_display()})"

class RawMaterial(models.Model):
    material_type = models.ForeignKey(RawMaterialType, on_delete=models.CASCADE)
    supplier = models.ForeignKey(Supplier, on_delete=models.SET_NULL, null=True, blank=True)
    harvest = models.ForeignKey(
        'production.Harvest',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='raw_materials'
    )
    is_harvest_material = models.BooleanField(default=False)
    quantity = models.FloatField()
    unit_cost = models.DecimalField(max_digits=8, decimal_places=2)
    received_date = models.DateField(auto_now_add=True)
    expiration_date = models.DateField(null=True, blank=True)
    optimal_quantity = models.FloatField(default=0)
    needs_reorder = models.BooleanField(default=False)
    last_ordered = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    
    def delete(self, *args, **kwargs):
        # Check for active fermentation batches
        if hasattr(self, 'fermentation_batches'):
            active_batches = self.fermentation_batches.filter(
                Q(current_status='PR') | Q(current_status='ML') | Q(current_status='AG')
            )
            
            if active_batches.exists():
                raise ValidationError(
                    "Cannot delete raw material that is used in active fermentation batches."
                )
        
        # Perform actual deletion
        super().delete(*args, **kwargs)
    
    def save(self, *args, **kwargs):
        from inventory.ml_services import predict_stock_needs
        
        # Check if material_type_id is set instead of material_type
        if not self.expiration_date and self.material_type_id:
            try:
                material_type = RawMaterialType.objects.get(id=self.material_type_id)
                self.expiration_date = date.today() + timedelta(days=material_type.shelf_life)
            except RawMaterialType.DoesNotExist:
                pass
        
        # Check if material_type_id is set before accessing material_type
        if self.material_type_id and (not self.optimal_quantity or not self.pk):
            supplier_name = self.supplier.name if self.supplier else "Unknown"
            expiration = self.expiration_date if self.expiration_date else date.today() + timedelta(days=365)
            
            try:
                material_type = RawMaterialType.objects.get(id=self.material_type_id)
                self.optimal_quantity = predict_stock_needs(
                    material_type.name,
                    supplier_name,
                    float(self.unit_cost),
                    expiration
                )
            except RawMaterialType.DoesNotExist:
                # Fallback if material type doesn't exist
                self.optimal_quantity = 500
        
        super().save(*args, **kwargs)

class WineProduct(models.Model):
    WINE_TYPES = [
        ('RD', 'Red'),
        ('WT', 'White'),
        ('RS', 'Rosé'),
        ('SP', 'Sparkling'),
    ]
    
    name = models.CharField(max_length=100)
    wine_type = models.CharField(max_length=2, choices=WINE_TYPES)
    vintage = models.PositiveIntegerField()
    batch = models.OneToOneField(
        FermentationBatch, 
        on_delete=models.SET_NULL,
        related_name='produced_wine',
        null=True,
        blank=True
    )
    bottle_size_ml = models.PositiveIntegerField(default=750)
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=8, decimal_places=2)
    predicted_demand = models.PositiveIntegerField(default=0)
    min_stock_level = models.PositiveIntegerField(default=50)
    expiration_date = models.DateField(null=True, blank=True)
    
    def save(self, *args, **kwargs):
        from inventory.ml_services import generate_sales_forecast
        
        # Set default expiration date if not provided (wines typically last 2-5 years)
        if not self.expiration_date and not self.pk:
            # Different wine types have different shelf lives
            shelf_life_days = {
                'RD': 1825,  # Red wine: 5 years
                'WT': 1095,  # White wine: 3 years
                'RS': 730,   # Rosé: 2 years
                'SP': 1095   # Sparkling: 3 years
            }
            days = shelf_life_days.get(self.wine_type, 1095)  # Default 3 years
            self.expiration_date = date.today() + timedelta(days=days)
        
        if not self.pk or 'quantity' in kwargs.get('update_fields', []):
            forecast = generate_sales_forecast(
                self.wine_type,
                self.vintage
            )
            self.predicted_demand = forecast['predicted_quantity']
        super().save(*args, **kwargs)
    
    @property
    def stock_status(self):
        if self.quantity < self.min_stock_level:
            return "Low"
        if self.quantity < self.predicted_demand * 1.2:
            return "Medium"
        return "High"
    
    def __str__(self):
        return f"{self.name} ({self.get_wine_type_display()} {self.vintage})"
    
class StockAlert(models.Model):
    PRIORITY_CHOICES = [
        (1, 'Info'),
        (2, 'Warning'),
        (3, 'Critical'),
    ]
    
    ALERT_TYPES = [
        ('low_stock', 'Low Stock'),
        ('reorder', 'Reorder Needed'),
        ('predicted_shortfall', 'Predicted Shortfall'),
        ('quality', 'Quality Issue'),
        ('expiring', 'Expiring Soon'),
    ]
    
    material = models.ForeignKey(RawMaterial, on_delete=models.CASCADE, null=True, blank=True)
    product = models.ForeignKey(WineProduct, on_delete=models.CASCADE, null=True, blank=True)
    alert_type = models.CharField(max_length=50, choices=ALERT_TYPES)
    message = models.TextField()
    priority = models.IntegerField(choices=PRIORITY_CHOICES, default=2)
    resolved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    
    def __str__(self):
        return f"{self.get_alert_type_display()} - {self.message}"

class InventoryTransaction(models.Model):
    TRANSACTION_TYPES = [
        ('RCV', 'Received'),
        ('USE', 'Used'),
        ('ADJ', 'Adjusted'),
        ('SHP', 'Shipped'),
        ('PRO', 'Production'),
    ]
    
    transaction_type = models.CharField(max_length=3, choices=TRANSACTION_TYPES)
    material = models.ForeignKey(RawMaterial, on_delete=models.SET_NULL, null=True, blank=True)
    product = models.ForeignKey(WineProduct, on_delete=models.SET_NULL, null=True, blank=True)
    quantity = models.FloatField()
    transaction_date = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True)
    batch = models.ForeignKey(FermentationBatch, on_delete=models.SET_NULL, null=True, blank=True)
    fermentation_batch = models.ForeignKey(
        'production.FermentationBatch',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inventory_transactions'
    )
    
    @classmethod
    def create_fermentation_deduction(cls, material, quantity, batch, notes=""):
        """Helper method to create fermentation deduction transaction"""
        return cls.objects.create(
            transaction_type='USE',
            material=material,
            quantity=quantity,
            batch=batch,
            notes=notes
        )
    
    def __str__(self):
        item = self.material or self.product
        return f"{self.get_transaction_type_display()} - {item} ({self.quantity})"

class Order(models.Model):
    ORDER_STATUS = [
        ('PENDING', 'Pending'),
        ('PROCESSING', 'Processing'),
        ('SHIPPED', 'Shipped'),
        ('DELIVERED', 'Delivered'),
        ('WELL_DONE', 'Well Done'),
        ('CANCELLED', 'Cancelled'),
    ]
    
    product = models.ForeignKey(WineProduct, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField()
    order_date = models.DateTimeField(auto_now_add=True)
    customer_name = models.CharField(max_length=100)
    customer_email = models.EmailField()
    customer_phone = models.CharField(max_length=20, null=True, blank=True)
    shipping_address = models.TextField()
    status = models.CharField(max_length=20, choices=ORDER_STATUS, default='PENDING')
    delivery_location = models.ForeignKey(Location, on_delete=models.SET_NULL, null=True, blank=True)
    preferred_delivery_time = models.DateTimeField(null=True, blank=True)
    assigned_route = models.ForeignKey('DistributionRoute', on_delete=models.SET_NULL, null=True, blank=True)
    # Dispatch tracking
    dispatch_time = models.DateTimeField(null=True, blank=True, help_text="Time when order was dispatched from warehouse")
    # AI delivery tracking fields
    ai_estimated_delivery_hours = models.FloatField(null=True, blank=True, help_text="AI estimated delivery time in hours")
    ai_estimated_delivery_time = models.DateTimeField(null=True, blank=True, help_text="AI calculated delivery deadline")
    estimated_delivery_cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="AI estimated delivery cost")
    vehicle_type = models.CharField(max_length=50, null=True, blank=True, help_text="AI selected vehicle type")
    route_confidence = models.IntegerField(null=True, blank=True, help_text="AI route confidence score (0-100)")
    delivery_alert_sent = models.BooleanField(default=False, help_text="Alert sent for delayed delivery")
    actual_delivery_time = models.DateTimeField(null=True, blank=True, help_text="Actual delivery completion time")
    
    @property
    def is_delivery_delayed(self):
        """Check if delivery is delayed by more than 2 hours"""
        if not self.ai_estimated_delivery_time:
            return False
        from django.utils import timezone
        return timezone.now() > self.ai_estimated_delivery_time + timezone.timedelta(hours=2)
    
    @property
    def delivery_delay_hours(self):
        """Calculate delay in hours"""
        if not self.ai_estimated_delivery_time:
            return 0
        from django.utils import timezone
        if timezone.now() > self.ai_estimated_delivery_time:
            return (timezone.now() - self.ai_estimated_delivery_time).total_seconds() / 3600
        return 0
    
    def __str__(self):
        return f"Order #{self.id} - {self.product.name}"
    
    def clean(self):
        if self.quantity > self.product.quantity:
            raise ValidationError(f"Not enough stock for {self.product.name}. Available: {self.product.quantity}")
    
    def save(self, *args, **kwargs):
        from inventory.utils.geocoding import geocoding_service
        from django.utils import timezone
        
        # Auto-create location if address is provided but no location
        if self.shipping_address and not self.delivery_location:
            # Create a new location for this customer
            coordinates = geocoding_service.geocode_address(self.shipping_address)
            
            # Create location with individual latitude/longitude fields
            location_data = {
                'name': f"Customer {self.customer_name}",
                'address': self.shipping_address,
                'is_customer': True
            }
            
            # Set coordinates if available
            if coordinates:
                location_data['longitude'] = coordinates[0]
                location_data['latitude'] = coordinates[1]
            
            self.delivery_location = Location.objects.create(**location_data)
        
        # Calculate AI estimated delivery time on first save
        if not self.pk and not self.ai_estimated_delivery_time:
            # Get AI route recommendation
            try:
                from inventory.utils.route_optimizer import get_smart_route
                route_data = get_smart_route(
                    destination=self.shipping_address,
                    quantity=self.quantity,
                    time_of_day=timezone.now().hour
                )
                self.ai_estimated_delivery_hours = route_data.get('estimated_hours', 48)
                self.ai_estimated_delivery_time = timezone.now() + timezone.timedelta(hours=self.ai_estimated_delivery_hours)
                self.estimated_delivery_cost = route_data.get('estimated_cost', 100)
                self.vehicle_type = route_data.get('vehicle_type', 'Medium Truck')
                self.route_confidence = route_data.get('confidence', 85)
            except:
                # Fallback values
                self.ai_estimated_delivery_hours = 48
                self.ai_estimated_delivery_time = timezone.now() + timezone.timedelta(hours=48)
                self.estimated_delivery_cost = 100
                self.vehicle_type = 'Medium Truck'
                self.route_confidence = 70
        
        # Set dispatch time when status changes to PROCESSING
        if self.pk and self.status == 'PROCESSING' and not self.dispatch_time:
            self.dispatch_time = timezone.now()
        
        super().save(*args, **kwargs)

class SupplierDelivery(models.Model):
    DELIVERY_STATUS = [
        ('SCHEDULED', 'Scheduled'),
        ('IN_TRANSIT', 'In Transit'),
        ('DELIVERED', 'Delivered'),
        ('DELAYED', 'Delayed'),
    ]
    
    supplier = models.ForeignKey(Supplier, on_delete=models.CASCADE)
    raw_material = models.ForeignKey(RawMaterial, on_delete=models.CASCADE)
    quantity = models.FloatField()
    scheduled_delivery_date = models.DateTimeField()
    actual_delivery_date = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=DELIVERY_STATUS, default='SCHEDULED')
    route = models.ForeignKey('DistributionRoute', on_delete=models.SET_NULL, null=True, blank=True)
    
    def __str__(self):
        return f"Delivery #{self.id} - {self.supplier.name}"

class DistributionRoute(models.Model):
    ROUTE_TYPES = [
        ('SUPPLIER', 'Supplier Delivery'),
        ('CUSTOMER', 'Customer Distribution'),
    ]
    
    route_type = models.CharField(max_length=10, choices=ROUTE_TYPES, default='CUSTOMER')
    origin = models.ForeignKey(Location, on_delete=models.CASCADE, related_name='origin_routes')
    destination = models.ForeignKey(Location, on_delete=models.CASCADE, related_name='destination_routes')
    distance_km = models.FloatField()
    vehicle = models.ForeignKey(Vehicle, on_delete=models.SET_NULL, null=True, blank=True)
    estimated_hours = models.FloatField()
    cost = models.DecimalField(max_digits=10, decimal_places=2)
    recommended = models.BooleanField(default=False)
    # Add AI prediction features
    vehicle_type = models.IntegerField(choices=Vehicle.VEHICLE_TYPES, default=1)  # Default to Medium Truck
    time_of_day = models.IntegerField(choices=[(0, 'Morning'), (1, 'Afternoon'), (2, 'Evening')], default=1)
    road_conditions = models.IntegerField(choices=[(0, 'Good'), (1, 'Average'), (2, 'Poor')], default=1)
    traffic_level = models.FloatField(default=0.5)
    region = models.CharField(max_length=50, default='Kigali')
    
    def __str__(self):
        return f"{self.origin} to {self.destination} ({self.get_route_type_display()})"