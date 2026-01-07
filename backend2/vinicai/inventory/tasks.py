# inventory/tasks.py
from celery import shared_task
from .models import RawMaterial, WineProduct, StockAlert
from .ml_services import predict_stock_needs, generate_sales_forecast
from datetime import date, timedelta
import logging

logger = logging.getLogger(__name__)

@shared_task
def daily_inventory_analysis():
    """Periodic task for inventory optimization"""
    logger.info("Starting daily inventory analysis")
    
    # 1. Update raw material predictions
    for material in RawMaterial.objects.all():
        # Handle None values safely
        supplier_name = material.supplier.name if material.supplier else "Unknown"
        expiration = material.expiration_date if material.expiration_date else date.today() + timedelta(days=365)
        
        material.optimal_quantity = predict_stock_needs(
            material.material_type.name,
            supplier_name,
            float(material.unit_cost),
            expiration
        )
        
        # Update reorder flag
        material.needs_reorder = material.quantity < 0.2 * material.optimal_quantity
        material.save(update_fields=['optimal_quantity', 'needs_reorder'])
    
    # 2. Update wine product forecasts - FIXED HERE
    for product in WineProduct.objects.all():
        forecast = generate_sales_forecast(
            product.wine_type,  # Only pass wine_type and vintage
            product.vintage
        )
        product.predicted_demand = forecast['predicted_quantity']
        product.save(update_fields=['predicted_demand'])
    
    logger.info("Completed daily inventory analysis")
@shared_task
def check_expiring_materials():
    """Daily check for expiring materials"""
    threshold = date.today() + timedelta(days=10)
    expiring = RawMaterial.objects.filter(
        expiration_date__lte=threshold, 
        expiration_date__gt=date.today()
    )
    
    for material in expiring:
        days_left = (material.expiration_date - date.today()).days
        StockAlert.objects.update_or_create(
            material=material,
            alert_type='EXP',
            resolved=False,
            defaults={
                'message': f"{material.material_type.name} expiring in {days_left} days",
                'priority': 2
            }
        )
    
    logger.info(f"Checked {expiring.count()} expiring materials")