from rest_framework import serializers
from .models import AgingProcess, AgingReading, QualityTest, ComplianceCheck

class AgingReadingSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgingReading
        fields = '__all__'
        read_only_fields = ['anomaly_detected']

class AgingProcessSerializer(serializers.ModelSerializer):
    readings = AgingReadingSerializer(many=True, read_only=True)
    
    class Meta:
        model = AgingProcess
        fields = '__all__'

class QualityTestSerializer(serializers.ModelSerializer):
    class Meta:
        model = QualityTest
        fields = '__all__'

class ComplianceCheckSerializer(serializers.ModelSerializer):
    class Meta:
        model = ComplianceCheck
        fields = '__all__'