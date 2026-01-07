from rest_framework import serializers
from .models import Driver, Vehicle, Shipment, TrackingUpdate, SupplierDelivery, DeliveryUpdate

class DriverSerializer(serializers.ModelSerializer):
    class Meta:
        model = Driver
        fields = '__all__'

class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = '__all__'

class TrackingUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = TrackingUpdate
        fields = '__all__'

class ShipmentSerializer(serializers.ModelSerializer):
    driver_name = serializers.ReadOnlyField()
    order_id = serializers.ReadOnlyField()
    tracking_updates = TrackingUpdateSerializer(many=True, read_only=True)
    
    class Meta:
        model = Shipment
        fields = '__all__'

class ShipmentCreateSerializer(serializers.ModelSerializer):
    orderId = serializers.IntegerField(write_only=True)
    warehouseLocation = serializers.CharField(write_only=True)
    destinationAddress = serializers.CharField(write_only=True)
    vehicleType = serializers.CharField(write_only=True)
    assignedDriver = serializers.CharField(write_only=True, required=False, allow_blank=True)
    plannedDeparture = serializers.DateTimeField(write_only=True)
    estimatedArrival = serializers.DateTimeField(write_only=True)
    deliveryPriority = serializers.CharField(write_only=True)
    trackingNumber = serializers.CharField(write_only=True)
    realTimeTracking = serializers.BooleanField(write_only=True)
    
    class Meta:
        model = Shipment
        fields = ['id', 'tracking_number', 'status', 'orderId', 'warehouseLocation', 'destinationAddress', 'vehicleType', 
                 'assignedDriver', 'plannedDeparture', 'estimatedArrival', 'deliveryPriority',
                 'trackingNumber', 'realTimeTracking']
    
    def create(self, validated_data):
        from inventory.models import Order
        
        order_id = validated_data.pop('orderId')
        warehouse_location = validated_data.pop('warehouseLocation')
        destination_address = validated_data.pop('destinationAddress')
        vehicle_type = validated_data.pop('vehicleType')
        assigned_driver = validated_data.pop('assignedDriver', '')
        planned_departure = validated_data.pop('plannedDeparture')
        estimated_arrival = validated_data.pop('estimatedArrival')
        delivery_priority = validated_data.pop('deliveryPriority')
        tracking_number = validated_data.pop('trackingNumber')
        real_time_tracking = validated_data.pop('realTimeTracking')
        
        # Auto-generate tracking_number if not provided
        if not tracking_number:
            import time
            tracking_number = f'TRK{int(time.time() * 1000) % 1000000}'
        
        try:
            order = Order.objects.get(id=order_id)
        except Order.DoesNotExist:
            raise serializers.ValidationError(f'Order with id {order_id} not found')
        
        driver = None
        if assigned_driver:
            try:
                driver = Driver.objects.get(id=assigned_driver)
            except (Driver.DoesNotExist, ValueError):
                pass
        
        shipment = Shipment.objects.create(
            order=order,
            tracking_number=tracking_number,
            warehouse_location=warehouse_location,
            destination_address=destination_address,
            vehicle_type=vehicle_type,
            driver=driver,
            planned_departure=planned_departure,
            estimated_arrival=estimated_arrival,
            delivery_priority=delivery_priority,
            real_time_tracking=real_time_tracking,
            current_location=warehouse_location
        )
        
        # Create initial tracking update
        TrackingUpdate.objects.create(
            shipment=shipment,
            status='CREATED',
            location=warehouse_location,
            message='Shipment created and ready for dispatch'
        )
        
        return shipment

class DeliveryUpdateSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)
    
    class Meta:
        model = DeliveryUpdate
        fields = '__all__'

class SupplierDeliverySerializer(serializers.ModelSerializer):
    updates = DeliveryUpdateSerializer(many=True, read_only=True)
    is_delayed = serializers.ReadOnlyField()
    delay_hours = serializers.ReadOnlyField()
    order_id = serializers.ReadOnlyField(source='order.id')
    order_details = serializers.SerializerMethodField()
    
    class Meta:
        model = SupplierDelivery
        fields = '__all__'
    
    def get_order_details(self, obj):
        if obj.order:
            total_amount = float(obj.order.product.unit_price) * obj.order.quantity if obj.order.product else 0.00
            return {
                'id': obj.order.id,
                'total_amount': str(total_amount),
                'status': obj.order.status,
                'created_at': obj.order.order_date,
                'shipping_address': obj.order.shipping_address
            }
        return {'id': 'N/A', 'total_amount': '0.00', 'status': 'Unknown', 'created_at': None, 'shipping_address': None}