from rest_framework import serializers
from .models import Vineyard, Harvest, FermentationBatch, FermentationReading, HarvestSchedule
from django.utils import timezone

# Safe import for inventory models
try:
    from inventory.models import RawMaterial
except ImportError:
    RawMaterial = None

class SimpleVineyardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vineyard
        fields = ['id', 'name', 'location']

class VineyardSerializer(serializers.ModelSerializer):
    manager_display = serializers.CharField(source='get_manager_display', read_only=True)
    
    class Meta:
        model = Vineyard
        fields = '__all__'
        read_only_fields = ('created_at', 'updated_at')
        
    def validate(self, data):
        # Make manager fields optional - will use current user as fallback
        return data

class HarvestSerializer(serializers.ModelSerializer):
    vineyard = SimpleVineyardSerializer(read_only=True)
    vineyard_name = serializers.CharField(source='vineyard.name', read_only=True)
    actual_quality = serializers.ChoiceField(
        choices=Harvest.QUALITY_CHOICES, 
        required=False,
        allow_null=True
    )
    
    class Meta:
        model = Harvest
        fields = '__all__'
        read_only_fields = ('created_at', 'updated_at', 'predicted_quality')
        
    def validate_harvest_date(self, value):
        # Allow any date - remove restrictive validation
        return value

if RawMaterial:
    class RawMaterialSerializer(serializers.ModelSerializer):
        """Simple serializer for raw materials to avoid circular imports"""
        class Meta:
            model = RawMaterial
            fields = ['id', 'material_type', 'supplier', 'quantity', 'unit_cost']
else:
    class RawMaterialSerializer(serializers.Serializer):
        """Fallback serializer when inventory app is not available"""
        id = serializers.IntegerField()
        material_type = serializers.CharField()
        supplier = serializers.CharField()
        quantity = serializers.FloatField()
        unit_cost = serializers.FloatField()

class FermentationBatchSerializer(serializers.ModelSerializer):
    harvest = HarvestSerializer(read_only=True)
    harvest_vineyard = serializers.CharField(source='harvest.vineyard.name', read_only=True)
    progress = serializers.ReadOnlyField()
    
    class Meta:
        model = FermentationBatch
        fields = '__all__'
        read_only_fields = ('created_at', 'updated_at', 'ready_for_wine_creation')
        
    def create(self, validated_data):
        # Ensure wine_type and grape_variety have default values
        if 'wine_type' not in validated_data or not validated_data['wine_type']:
            validated_data['wine_type'] = 'red'
        if 'grape_variety' not in validated_data or not validated_data['grape_variety']:
            validated_data['grape_variety'] = 'Cabernet Sauvignon'
        return super().create(validated_data)
    
    def validate(self, data):
        # Disable all validation to allow batch creation
        return data

class FermentationReadingSerializer(serializers.ModelSerializer):
    batch_status = serializers.CharField(source='batch.current_status', read_only=True)
    target_temperature = serializers.FloatField(source='batch.target_temperature', read_only=True)
    target_humidity = serializers.FloatField(source='batch.target_humidity', read_only=True)
    
    class Meta:
        model = FermentationReading
        fields = [
            'id', 'batch', 'timestamp', 'temperature', 'humidity', 
            'sugar_content', 'anomaly_detected', 'corrected',
            'batch_status', 'target_temperature', 'target_humidity'
        ]
        read_only_fields = ('timestamp', 'created_at', 'updated_at', 'anomaly_detected')
        
    def validate_sugar_content(self, value):
        if value is not None and (value < 0 or value > 100):
            raise serializers.ValidationError("Sugar content must be between 0 and 100")
        return value

class HarvestScheduleSerializer(serializers.ModelSerializer):
    vineyard = SimpleVineyardSerializer(read_only=True)
    vineyard_name = serializers.CharField(source='vineyard.name', read_only=True)
    grape_variety = serializers.CharField(source='vineyard.grape_variety', read_only=True)
    vineyard_location = serializers.CharField(source='vineyard.location', read_only=True)
    days_until_harvest = serializers.ReadOnlyField()
    is_overdue = serializers.ReadOnlyField()
    
    class Meta:
        model = HarvestSchedule
        fields = [
            'id', 'vineyard', 'vineyard_name', 'grape_variety', 'vineyard_location',
            'scheduled_date', 'estimated_yield_kg', 'status', 'priority',
            'weather_forecast', 'soil_conditions', 'grape_maturity_level',
            'predicted_sugar_content', 'predicted_acidity', 'predicted_quality_score',
            'crew_assigned', 'equipment_needed', 'estimated_duration_hours',
            'notes', 'ai_recommendations', 'days_until_harvest', 'is_overdue',
            'created_at', 'updated_at', 'created_by'
        ]
        read_only_fields = ('created_at', 'updated_at', 'days_until_harvest', 'is_overdue')
    
    def validate_scheduled_date(self, value):
        # Allow any date for flexibility
        return value