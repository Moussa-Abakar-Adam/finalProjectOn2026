# inventory/management/commands/daily_inventory.py
import os
from django.core.management.base import BaseCommand
from inventory.models import RawMaterial, WineProduct
from inventory.ml_services import predict_stock_needs, generate_sales_forecast
from datetime import date

class Command(BaseCommand):
    help = 'Run daily inventory analysis tasks'
    
    def handle(self, *args, **kwargs):
        self.stdout.write("Starting daily inventory analysis...")
        
        # Update all raw material predictions
        for material in RawMaterial.objects.all():
            material.optimal_quantity = predict_stock_needs(
                material.material_type.name,
                material.supplier.name,
                float(material.unit_cost),
                material.expiration_date
            )
            material.save(update_fields=['optimal_quantity'])
        
        # Update all wine product forecasts
        for product in WineProduct.objects.all():
            product.predicted_demand = generate_sales_forecast(
                product.wine_type,
                product.vintage
            )
            product.save(update_fields=['predicted_demand'])
        
        self.stdout.write(self.style.SUCCESS("Daily inventory tasks completed!"))