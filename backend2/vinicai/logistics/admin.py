from django.contrib import admin
from .models import Driver, Vehicle, Shipment, TrackingUpdate

@admin.register(Driver)
class DriverAdmin(admin.ModelAdmin):
    list_display = ['name', 'phone', 'license_number', 'is_available', 'created_at']
    list_filter = ['is_available', 'created_at']
    search_fields = ['name', 'phone', 'license_number']

@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ['name', 'vehicle_type', 'capacity', 'is_available', 'cost_per_km']
    list_filter = ['vehicle_type', 'is_available']
    search_fields = ['name']

@admin.register(Shipment)
class ShipmentAdmin(admin.ModelAdmin):
    list_display = ['tracking_number', 'order', 'status', 'driver', 'delivery_priority', 'created_at']
    list_filter = ['status', 'delivery_priority', 'vehicle_type', 'created_at']
    search_fields = ['tracking_number', 'order__id']
    readonly_fields = ['id', 'created_at', 'updated_at']

@admin.register(TrackingUpdate)
class TrackingUpdateAdmin(admin.ModelAdmin):
    list_display = ['shipment', 'status', 'location', 'timestamp']
    list_filter = ['status', 'timestamp']
    search_fields = ['shipment__tracking_number', 'location']