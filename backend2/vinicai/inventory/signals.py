# inventory/signals.py
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from .models import RawMaterial, WineProduct, StockAlert, Order, SupplierDelivery, DistributionRoute  # Added DistributionRoute

from .ml_services import predict_stock_needs
from datetime import date, timedelta
from .models import RawMaterial, WineProduct, StockAlert, Order, SupplierDelivery
import logging
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

from .models import Order, StockAlert
logger = logging.getLogger(__name__)

@receiver(pre_save, sender=RawMaterial)
def set_optimal_quantity(sender, instance, **kwargs):
    """Set optimal quantity using AI prediction"""
    # Get update_fields or empty list if None
    update_fields = kwargs.get('update_fields') or []
    
    # Skip if this is an optimal_quantity update to prevent infinite loop
    if 'optimal_quantity' in update_fields:
        return

    # Calculate optimal quantity for new instances or when not specifically updating optimal_quantity
    if not instance.pk:
        supplier_name = instance.supplier.name if instance.supplier else "Unknown"
        expiration = instance.expiration_date if instance.expiration_date else date.today() + timedelta(days=365)
        
        instance.optimal_quantity = predict_stock_needs(
            instance.material_type.name,
            supplier_name,
            float(instance.unit_cost),
            expiration
        )

@receiver(post_save, sender=RawMaterial)
def check_raw_material_alerts(sender, instance, created, **kwargs):
    """Generate alerts for raw materials"""
    # Low stock alert
    if instance.quantity < 0.15 * instance.optimal_quantity:
        priority = 3 if instance.quantity < 0.1 * instance.optimal_quantity else 2
        StockAlert.objects.update_or_create(
            material=instance,
            alert_type='low_stock',
            resolved=False,
            defaults={
                'message': f"Critical low stock: {instance.material_type.name} ({instance.quantity}/{instance.optimal_quantity})",
                'priority': priority
            }
        )
    
    # Expiring soon alert
    if instance.expiration_date and (instance.expiration_date - date.today()).days < 7:
        days_left = (instance.expiration_date - date.today()).days
        StockAlert.objects.update_or_create(
            material=instance,
            alert_type='expiring',
            resolved=False,
            defaults={
                'message': f"Expiring soon: {instance.material_type.name} in {days_left} days",
                'priority': 2
            }
        )

@receiver(post_save, sender=Order)
def update_stock_on_order(sender, instance, created, **kwargs):
    if created:
        instance.product.quantity -= instance.quantity
        instance.product.save()
        
@receiver(post_save, sender=WineProduct)
def check_wine_product_alerts(sender, instance, created, **kwargs):
    """Generate alerts for wine products"""
    # Low stock alert
    if instance.quantity < max(50, instance.predicted_demand * 0.8):
        priority = 3 if instance.quantity < 0.5 * instance.min_stock_level else 2
        StockAlert.objects.update_or_create(
            product=instance,
            alert_type='low_stock',
            resolved=False,
            defaults={
                'message': f"Low stock: {instance.name} ({instance.quantity}/{instance.min_stock_level})",
                'priority': priority
            }
        )
    
    # High predicted demand alert
    if instance.predicted_demand > instance.quantity * 1.5:
        StockAlert.objects.update_or_create(
            product=instance,
            alert_type='high_demand',
            resolved=False,
            defaults={
                'message': f"High predicted demand: {instance.name} (Stock: {instance.quantity}, Predicted: {instance.predicted_demand})",
                'priority': 2
            }
        )
    ####
@receiver(post_save, sender=Order)
def update_inventory_on_order(sender, instance, created, **kwargs):
    if created and instance.status == 'PROCESSING':
        # Deduct the ordered quantity from stock
        product = instance.product
        product.quantity -= instance.quantity
        product.save()
        
        # Create a low stock alert if needed
        if product.quantity < product.min_stock_level:
            StockAlert.objects.create(
                product=product,
                alert_type='low_stock',
                message=f"Low stock alert for {product.name}. Current: {product.quantity}, Minimum: {product.min_stock_level}",
                priority=2
            )

@receiver(post_save, sender=SupplierDelivery)
def send_delivery_update(sender, instance, created, **kwargs):
    """Send real-time update when a delivery is updated"""
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        "logistics_updates",
        {
            "type": "logistics.update",
            "data": {
                "type": "delivery_update",
                "delivery": {
                    'id': instance.id,
                    'supplier': instance.supplier.name,
                    'material': instance.raw_material.material_type.name,
                    'quantity': instance.quantity,
                    'status': instance.status,
                    'scheduled_delivery': instance.scheduled_delivery_date.isoformat(),
                    'actual_delivery': instance.actual_delivery_date.isoformat() if instance.actual_delivery_date else None,
                }
            }
        }
    )

@receiver(post_save, sender=DistributionRoute)
def send_route_update(sender, instance, created, **kwargs):
    if created and instance.recommended:
        try:
            channel_layer = get_channel_layer()
            if hasattr(channel_layer, 'group_send'):
                async_to_sync(channel_layer.group_send)(
                    "logistics_updates",
                    {
                        "type": "logistics.update",
                        "data": {
                            "type": "route_update",
                            "route": {
                                'id': instance.id,
                                'origin': instance.origin,
                                'destination': instance.destination,
                                'distance_km': instance.distance_km,
                                'estimated_hours': instance.estimated_hours,
                                'cost': float(instance.cost),
                                'recommended': instance.recommended,
                            }
                        }
                    }
                )
        except Exception as e:
            # Log the error but don't break the application
            print(f"WebSocket error: {e}")