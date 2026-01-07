from django.db import models
from inventory.models import WineProduct

class SalesRecord(models.Model):
    product = models.ForeignKey(WineProduct, on_delete=models.CASCADE)
    sale_date = models.DateField()
    quantity = models.PositiveIntegerField()
    revenue = models.DecimalField(max_digits=10, decimal_places=2)
    channel = models.CharField(max_length=50)  # Online, Retail, Wholesale
    region = models.CharField(max_length=100)
    promotion = models.BooleanField(default=False)

class SalesForecast(models.Model):
    product = models.ForeignKey(WineProduct, on_delete=models.CASCADE)
    forecast_date = models.DateField()
    period_start = models.DateField()
    period_end = models.DateField()
    predicted_quantity = models.PositiveIntegerField()
    confidence_interval = models.JSONField(default=dict)  # {'lower': 100, 'upper': 150}
    generated_at = models.DateTimeField(auto_now_add=True)

class MarketTrend(models.Model):
    TREND_TYPES = [
        ('RG', 'Regional'),
        ('PR', 'Product Type'),
        ('CH', 'Channel'),
        ('CS', 'Consumer Segment'),
    ]
    
    trend_type = models.CharField(max_length=2, choices=TREND_TYPES)
    insight_date = models.DateField()
    parameters = models.JSONField(default=dict)  # e.g., {'region': 'Europe', 'trend': +15%}
    confidence_score = models.FloatField()
    generated_at = models.DateTimeField(auto_now_add=True)