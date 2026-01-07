from django.db import models
from django.conf import settings
from production.models import FermentationBatch

class AgingProcess(models.Model):
    batch = models.OneToOneField(
        FermentationBatch, 
        on_delete=models.CASCADE,
        related_name='aging_process'
    )
    container_type = models.CharField(max_length=50)  # Barrel, tank, etc.
    start_date = models.DateField()
    expected_duration_days = models.PositiveIntegerField()
    target_temperature = models.FloatField()
    target_humidity = models.FloatField()
    completed = models.BooleanField(default=False)

class AgingReading(models.Model):
    aging_process = models.ForeignKey(
        AgingProcess, 
        on_delete=models.CASCADE,
        related_name='readings'
    )
    timestamp = models.DateTimeField(auto_now_add=True)
    temperature = models.FloatField()
    humidity = models.FloatField()
    chemical_composition = models.JSONField(default=dict)  # {'ph': 3.2, 'alcohol': 13.5}
    anomaly_detected = models.BooleanField(default=False)

class QualityTest(models.Model):
    TEST_TYPES = [
        ('CH', 'Chemical'),
        ('OR', 'Organoleptic'),
        ('MI', 'Microbiological'),
    ]
    
    batch = models.ForeignKey(FermentationBatch, on_delete=models.CASCADE)
    test_type = models.CharField(max_length=2, choices=TEST_TYPES)
    test_date = models.DateField()
    parameters = models.JSONField(default=dict)  # Test-specific metrics
    passed = models.BooleanField(default=False)
    comments = models.TextField(blank=True)

class ComplianceCheck(models.Model):
    CHECK_TYPES = [
        ('LB', 'Labeling'),
        ('PR', 'Production'),
        ('ST', 'Storage'),
        ('SH', 'Shipping'),
    ]
    
    batch = models.ForeignKey(FermentationBatch, on_delete=models.CASCADE)
    check_type = models.CharField(max_length=2, choices=CHECK_TYPES)
    checked_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    check_date = models.DateField(auto_now_add=True)
    passed = models.BooleanField(default=False)
    regulation_standard = models.CharField(max_length=100)  # e.g., 'EU 2021/2117'
    notes = models.TextField(blank=True)