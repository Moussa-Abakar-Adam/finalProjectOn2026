from rest_framework import serializers
from .models import SalesRecord, SalesForecast, MarketTrend
from inventory.serializers import WineProductSerializer

class SalesRecordSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    
    class Meta:
        model = SalesRecord
        fields = '__all__'
        extra_kwargs = {
            'product': {'write_only': True}
        }

class SalesForecastSerializer(serializers.ModelSerializer):
    product_detail = WineProductSerializer(source='product', read_only=True)
    
    class Meta:
        model = SalesForecast
        fields = '__all__'
        extra_kwargs = {
            'product': {'write_only': True}
        }

class MarketTrendSerializer(serializers.ModelSerializer):
    class Meta:
        model = MarketTrend
        fields = '__all__'