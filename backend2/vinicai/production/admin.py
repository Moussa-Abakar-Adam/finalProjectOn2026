from django.contrib import admin
from .models import Vineyard, Harvest, FermentationBatch, FermentationReading

@admin.register(Vineyard)
class VineyardAdmin(admin.ModelAdmin):
    list_display = ('name', 'location', 'grape_variety')

@admin.register(Harvest)
class HarvestAdmin(admin.ModelAdmin):
    list_display = ('vineyard', 'harvest_date', 'yield_kg')

@admin.register(FermentationBatch)
class FermentationBatchAdmin(admin.ModelAdmin):
    list_display = ('harvest', 'start_date', 'current_status')

@admin.register(FermentationReading)
class FermentationReadingAdmin(admin.ModelAdmin):
    list_display = ('batch', 'timestamp', 'temperature', 'anomaly_detected')
    list_filter = ('anomaly_detected',)