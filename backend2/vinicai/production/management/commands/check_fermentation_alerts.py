from django.core.management.base import BaseCommand
from django.core.mail import send_mail
from django.conf import settings
from production.models import FermentationBatch
import logging

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Check for fermentation anomalies and send alerts'
    
    def handle(self, *args, **options):
        self.stdout.write('Checking for fermentation alerts...')
        
        try:
            # Find batches with critical anomalies
            critical_batches = FermentationBatch.objects.filter(
                readings__anomaly_detected=True,
                readings__corrected=False,
                completed=False
            ).distinct()
            
            for batch in critical_batches:
                # Count uncorrected anomalies
                anomaly_count = batch.readings.filter(
                    anomaly_detected=True,
                    corrected=False
                ).count()
                
                if anomaly_count >= 3:  # Send alert after 3 anomalies
                    self.send_alert(batch, anomaly_count)
                    self.stdout.write(f'Sent alert for batch {batch.id} with {anomaly_count} anomalies')
            
            self.stdout.write(self.style.SUCCESS('Alert check completed successfully'))
            
        except Exception as e:
            logger.error(f"Error in alert check: {str(e)}")
            self.stdout.write(self.style.ERROR(f'Error: {str(e)}'))
    
    def send_alert(self, batch, anomaly_count):
        """Send email alert for critical fermentation conditions"""
        subject = f"Critical Alert: Fermentation Batch #{batch.id}"
        message = f"""
        Critical anomalies detected in fermentation batch #{batch.id}.
        
        Details:
        - Batch: #{batch.id}
        - Status: {batch.get_current_status_display()}
        - Progress: {batch.progress}%
        - Anomalies: {anomaly_count} uncorrected anomalies
        
        Please check the fermentation conditions immediately.
        """
        
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            ['abakarm974@gmail.com'], 
            fail_silently=False,
        )