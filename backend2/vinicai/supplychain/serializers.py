from rest_framework import serializers
from .models import DistributionCenter, DeliveryRoute, Shipment, SupplierPerformance
from inventory.serializers import WineProductSerializer, SupplierSerializer

class DistributionCenterSerializer(serializers.ModelSerializer):
    class Meta:
        model = DistributionCenter
        fields = '__all__'

class DeliveryRouteSerializer(serializers.ModelSerializer):
    origin_name = serializers.CharField(source='origin.name', read_only=True)
    driver_name = serializers.CharField(source='assigned_driver.get_full_name', read_only=True)
    
    class Meta:
        model = DeliveryRoute
        fields = '__all__'

class ShipmentSerializer(serializers.ModelSerializer):
    product_detail = WineProductSerializer(source='product', read_only=True)
    route_info = DeliveryRouteSerializer(source='route', read_only=True)
    
    class Meta:
        model = Shipment
        fields = '__all__'

class SupplierPerformanceSerializer(serializers.ModelSerializer):
    supplier_detail = SupplierSerializer(source='supplier', read_only=True)
    
    class Meta:
        model = SupplierPerformance
        fields = '__all__'
        extra_kwargs = {'supplier': {'write_only': True}}