from django.db.models.signals import post_save
from django.dispatch import receiver
from production.models import FermentationReading
from .automated_monitor import compliance_monitor
from .fermentation_compliance import FermentationComplianceRules
import logging

logger = logging.getLogger(__name__)

@receiver(post_save, sender=FermentationReading)
def check_reading_compliance(sender, instance, created, **kwargs):
    """Automatically check compliance when a new fermentation reading is created"""
    if created:
        try:
            # Run compliance check on the new reading
            compliance_monitor.monitor_batch_compliance(instance.batch)
            
            # Also run wine-type specific compliance rules
            compliance_rules = FermentationComplianceRules()
            result = compliance_rules.check_real_time_compliance(instance)
            
            if not result['compliant']:
                logger.warning(f"Compliance violations detected for batch {instance.batch.id}: {result['violations']}")
            
        except Exception as e:
            logger.error(f"Error checking compliance for reading {instance.id}: {str(e)}")