from django.db import models
from django.utils import timezone
from .models import WineProduct

class WineAgingBatch(models.Model):
    AGING_STATUS = [
        ('AGING', 'Aging'),
        ('COMPLETED', 'Completed'),
        ('TERMINATED', 'Terminated'),
    ]
    
    wine_product = models.ForeignKey(WineProduct, on_delete=models.CASCADE, related_name='aging_batches')
    batch_number = models.CharField(max_length=50, unique=True)
    start_date = models.DateTimeField(default=timezone.now)
    target_duration_months = models.IntegerField()
    current_status = models.CharField(max_length=20, choices=AGING_STATUS, default='AGING')
    location = models.CharField(max_length=100)
    
    # Environmental conditions
    target_temperature = models.FloatField(default=15.0)
    target_humidity = models.FloatField(default=75.0)
    target_ph = models.FloatField(default=3.5)
    
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    def __str__(self):
        return f"{self.batch_number} - {self.wine_product.name}"
    
    @property
    def current_age_months(self):
        if self.completed_at:
            delta = self.completed_at - self.start_date
        else:
            delta = timezone.now() - self.start_date
        return delta.days / 30.44  # Average days per month
    
    @property
    def progress_percentage(self):
        return min(100, (self.current_age_months / self.target_duration_months) * 100)

class AgingReading(models.Model):
    aging_batch = models.ForeignKey(WineAgingBatch, on_delete=models.CASCADE, related_name='readings')
    timestamp = models.DateTimeField(default=timezone.now)
    temperature = models.FloatField()
    humidity = models.FloatField()
    ph_level = models.FloatField()
    alcohol_content = models.FloatField(null=True, blank=True)
    tannin_level = models.FloatField(null=True, blank=True)
    color_intensity = models.FloatField(null=True, blank=True)
    
    # Quality metrics
    clarity_score = models.FloatField(default=0.0)
    aroma_score = models.FloatField(default=0.0)
    taste_score = models.FloatField(default=0.0)
    overall_quality = models.FloatField(default=0.0)
    
    notes = models.TextField(blank=True)
    
    def __str__(self):
        return f"{self.aging_batch.batch_number} - {self.timestamp.strftime('%Y-%m-%d %H:%M')}"

class AgingAnomaly(models.Model):
    SEVERITY_LEVELS = [
        ('LOW', 'Low'),
        ('MEDIUM', 'Medium'),
        ('HIGH', 'High'),
        ('CRITICAL', 'Critical'),
    ]
    
    ANOMALY_TYPES = [
        ('TEMPERATURE', 'Temperature Deviation'),
        ('HUMIDITY', 'Humidity Issue'),
        ('PH_LEVEL', 'pH Level Anomaly'),
        ('QUALITY_DROP', 'Quality Degradation'),
        ('CONTAMINATION', 'Contamination Risk'),
        ('OXIDATION', 'Oxidation Detected'),
    ]
    
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('RESOLVED', 'Resolved'),
        ('IGNORED', 'Ignored'),
    ]
    
    aging_batch = models.ForeignKey(WineAgingBatch, on_delete=models.CASCADE, related_name='anomalies')
    reading = models.ForeignKey(AgingReading, on_delete=models.CASCADE, null=True, blank=True)
    anomaly_type = models.CharField(max_length=20, choices=ANOMALY_TYPES)
    severity = models.CharField(max_length=10, choices=SEVERITY_LEVELS)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='ACTIVE')
    
    detected_at = models.DateTimeField(default=timezone.now)
    resolved_at = models.DateTimeField(null=True, blank=True)
    
    description = models.TextField()
    recommended_action = models.TextField()
    confidence_score = models.FloatField(default=0.0)  # AI confidence in detection
    
    # Anomaly values
    expected_value = models.FloatField(null=True, blank=True)
    actual_value = models.FloatField(null=True, blank=True)
    deviation_percentage = models.FloatField(null=True, blank=True)
    
    def __str__(self):
        return f"{self.get_anomaly_type_display()} - {self.aging_batch.batch_number}"
    
    def resolve(self):
        self.status = 'RESOLVED'
        self.resolved_at = timezone.now()
        self.save()