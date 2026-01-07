from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import AgingReading, ComplianceCheck
from integration import detect_aging_anomaly, validate_compliance

@receiver(post_save, sender=AgingReading)
def check_aging_anomaly(sender, instance, created, **kwargs):
    if created:
        anomaly = detect_aging_anomaly(
            instance.temperature,
            instance.humidity,
            instance.chemical_composition,
            instance.aging_process.target_temperature,
            instance.aging_process.target_humidity
        )
        instance.anomaly_detected = anomaly
        instance.save(update_fields=['anomaly_detected'])

@receiver(post_save, sender=ComplianceCheck)
def auto_validate_compliance(sender, instance, created, **kwargs):
    if created and not instance.passed:
        passed = validate_compliance(
            instance.check_type,
            instance.regulation_standard,
            instance.batch.id
        )
        instance.passed = passed
        instance.save(update_fields=['passed'])