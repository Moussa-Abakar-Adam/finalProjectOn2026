from rest_framework import serializers
from rest_framework.response import Response
from rest_framework import  status

from django.conf import settings
from .models import (
    Supplier, RawMaterialType, RawMaterial, WineProduct, 
    StockAlert, InventoryTransaction, Order, SupplierDelivery, 
    DistributionRoute, Location, Vehicle
)

class SupplierSerializer(serializers.ModelSerializer):
    name = serializers.CharField(read_only=True)

    class Meta:
        model = Supplier
        fields = ['id', 'name', 'contact_person', 'email', 'phone', 'address', 
                 'reliability_score', 'delivery_time']
        
class RawMaterialTypeSerializer(serializers.ModelSerializer):
    name = serializers.CharField(read_only=True)

    class Meta:
        model = RawMaterialType
        fields = ['id', 'name', 'unit', 'shelf_life']

class RawMaterialSerializer(serializers.ModelSerializer):
    material_type = RawMaterialTypeSerializer(read_only=True)
    supplier = SupplierSerializer(read_only=True)
    material_type_name = serializers.CharField(source='material_type.name', read_only=True)
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)
    material_type_id = serializers.PrimaryKeyRelatedField(
        queryset=RawMaterialType.objects.all(), 
        source='material_type',
        write_only=True
    )
    supplier_id = serializers.PrimaryKeyRelatedField(
        queryset=Supplier.objects.all(), 
        source='supplier',
        write_only=True,
        required=False,
        allow_null=True
    )
    
    harvest_id = serializers.IntegerField(
        required=False,
        allow_null=True,
        write_only=True  
    )
    
    # Add fields to display harvest information
    harvest_source = serializers.SerializerMethodField(read_only=True)
    is_harvest_material = serializers.BooleanField(read_only=True)

    class Meta:
        model = RawMaterial
        fields = '__all__'
        extra_fields = [
            'material_type_name', 'supplier_name', 'material_type_id', 
            'supplier_id', 'harvest_id', 'harvest_source', 'is_harvest_material'
        ]

    def get_harvest_source(self, obj):
        """Get harvest source information for display"""
        if hasattr(obj, 'harvest') and obj.harvest:
            return f"Local Production - {obj.harvest.vineyard.name} Harvest"
        return None

    def validate(self, data):
        # Check if both supplier and harvest are provided
        if data.get('supplier') and data.get('harvest_id'):
            raise serializers.ValidationError(
                "Cannot specify both supplier and harvest. Choose one source for the material."
            )
        
        return data

def create(self, request, *args, **kwargs):
    try:
        print("Request data:", request.data)  # Add debug logging
        data = request.data.copy()
        harvest_id = data.get('harvest_id')
        
        serializer = self.get_serializer(data=data)
        print("Serializer data:", serializer.initial_data)  # Debug
        
        serializer.is_valid(raise_exception=True)
        print("Validated data:", serializer.validated_data)  # Debug
        
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
        
    except Exception as e:
        print("Error in create:", str(e))  # Debug
        return Response(
            {"error": str(e), "request_data": request.data},
            status=status.HTTP_400_BAD_REQUEST
        )
        
        return raw_material


class WineProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = WineProduct
        fields = '__all__'

class StockAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockAlert
        fields = '__all__'

class InventoryTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryTransaction
        fields = '__all__'

class LocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Location
        fields = '__all__'

class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = '__all__'

class OrderSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    delivery_location_data = LocationSerializer(source='delivery_location', read_only=True)
    predicted_delivery_time = serializers.SerializerMethodField()
    predicted_delivery_cost = serializers.SerializerMethodField()
    
    class Meta:
        model = Order
        fields = '__all__'
    
    def get_predicted_delivery_time(self, obj):
        return getattr(obj, '_predicted_delivery_time', None)
    
    def get_predicted_delivery_cost(self, obj):
        return getattr(obj, '_predicted_delivery_cost', None)

class SupplierDeliverySerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)
    raw_material_name = serializers.CharField(source='raw_material.material_type.name', read_only=True)
    
    class Meta:
        model = SupplierDelivery
        fields = '__all__'
        extra_kwargs = {
            'supplier': {'write_only': True},
            'raw_material': {'write_only': True}
        }

class DistributionRouteSerializer(serializers.ModelSerializer):
    origin_name = serializers.CharField(source='origin.name', read_only=True)
    destination_name = serializers.CharField(source='destination.name', read_only=True)
    vehicle_name = serializers.CharField(source='vehicle.name', read_only=True)
    
    class Meta:
        model = DistributionRoute
        fields = '__all__'