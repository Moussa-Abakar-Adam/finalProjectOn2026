from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from datetime import timedelta
from .aging_models import WineAgingBatch, AgingReading, AgingAnomaly
from .ai_anomaly_detector import WineAgingAnomalyDetector
from .models import WineProduct
from rest_framework import serializers

class AgingReadingSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgingReading
        fields = '__all__'

class AgingAnomalySerializer(serializers.ModelSerializer):
    class Meta:
        model = AgingAnomaly
        fields = '__all__'

class WineAgingBatchSerializer(serializers.ModelSerializer):
    current_age_months = serializers.ReadOnlyField()
    progress_percentage = serializers.ReadOnlyField()
    wine_product_name = serializers.CharField(source='wine_product.name', read_only=True)
    wine_type = serializers.CharField(source='wine_product.get_wine_type_display', read_only=True)
    
    class Meta:
        model = WineAgingBatch
        fields = '__all__'

class WineAgingViewSet(viewsets.ModelViewSet):
    serializer_class = WineAgingBatchSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return WineAgingBatch.objects.select_related('wine_product').all()
    
    @action(detail=False, methods=['get'])
    def active_batches(self, request):
        """Get all active aging batches"""
        batches = WineAgingBatch.objects.filter(current_status='AGING').select_related('wine_product')
        serializer = self.get_serializer(batches, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def add_reading(self, request, pk=None):
        """Add a new reading to an aging batch"""
        batch = self.get_object()
        
        reading_data = request.data.copy()
        reading_data['aging_batch'] = batch.id
        
        serializer = AgingReadingSerializer(data=reading_data)
        if serializer.is_valid():
            reading = serializer.save()
            
            # Run anomaly detection
            detector = WineAgingAnomalyDetector()
            anomalies = detector.detect_anomalies(batch)
            
            # Create anomaly records
            for anomaly_data in anomalies:
                detector.create_anomaly_record(batch, anomaly_data)
            
            return Response({
                'reading': serializer.data,
                'anomalies_detected': len(anomalies)
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['get'])
    def readings(self, request, pk=None):
        """Get all readings for a batch"""
        batch = self.get_object()
        readings = batch.readings.all().order_by('-timestamp')
        serializer = AgingReadingSerializer(readings, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def anomalies(self, request, pk=None):
        """Get all anomalies for a batch"""
        batch = self.get_object()
        anomalies = batch.anomalies.all().order_by('-detected_at')
        serializer = AgingAnomalySerializer(anomalies, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def dashboard_data(self, request):
        """Get dashboard data for wine aging overview"""
        active_batches = WineAgingBatch.objects.filter(current_status='AGING')
        
        # Get recent readings for environmental data
        recent_readings = AgingReading.objects.filter(
            timestamp__gte=timezone.now() - timedelta(hours=24),
            aging_batch__current_status='AGING'
        )
        
        # Calculate averages
        if recent_readings.exists():
            avg_temp = sum(r.temperature for r in recent_readings) / len(recent_readings)
            avg_humidity = sum(r.humidity for r in recent_readings) / len(recent_readings)
            avg_quality = sum(r.overall_quality for r in recent_readings) / len(recent_readings)
        else:
            avg_temp = avg_humidity = avg_quality = 0
        
        # Get active anomalies
        active_anomalies = AgingAnomaly.objects.filter(
            status='ACTIVE',
            aging_batch__current_status='AGING'
        )
        
        # Count batches by status
        batches_on_track = active_batches.filter(anomalies__isnull=True).distinct().count()
        batches_with_issues = active_batches.filter(anomalies__status='ACTIVE').distinct().count()
        
        return Response({
            'quality_metrics': {
                'overall_quality': round(avg_quality, 1),
                'batches_on_track': batches_on_track,
                'batches_with_issues': batches_with_issues,
                'total_active_batches': active_batches.count()
            },
            'environmental_data': {
                'average_temperature': round(avg_temp, 1),
                'average_humidity': round(avg_humidity, 1),
                'temperature_stability': 85,  # Could be calculated from variance
                'humidity_stability': 90,
                'air_quality_index': 95
            },
            'active_anomalies_count': active_anomalies.count()
        })
    
    @action(detail=False, methods=['post'])
    def run_anomaly_detection(self, request):
        """Run anomaly detection on all active batches"""
        detector = WineAgingAnomalyDetector()
        total_anomalies = 0
        
        active_batches = WineAgingBatch.objects.filter(current_status='AGING')
        
        for batch in active_batches:
            anomalies = detector.detect_anomalies(batch)
            for anomaly_data in anomalies:
                # Check if similar anomaly already exists
                existing = AgingAnomaly.objects.filter(
                    aging_batch=batch,
                    anomaly_type=anomaly_data['type'],
                    status='ACTIVE'
                ).first()
                
                if not existing:
                    detector.create_anomaly_record(batch, anomaly_data)
                    total_anomalies += 1
        
        return Response({
            'message': f'Anomaly detection completed',
            'new_anomalies_detected': total_anomalies,
            'batches_checked': active_batches.count()
        })

class AgingAnomalyViewSet(viewsets.ModelViewSet):
    serializer_class = AgingAnomalySerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return AgingAnomaly.objects.select_related('aging_batch', 'aging_batch__wine_product').all()
    
    @action(detail=False, methods=['get'])
    def active_anomalies(self, request):
        """Get all active anomalies"""
        anomalies = self.get_queryset().filter(status='ACTIVE').order_by('-detected_at')
        serializer = self.get_serializer(anomalies, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def resolve(self, request, pk=None):
        """Resolve an anomaly"""
        anomaly = self.get_object()
        anomaly.resolve()
        
        return Response({
            'message': 'Anomaly resolved successfully',
            'anomaly_id': anomaly.id
        })