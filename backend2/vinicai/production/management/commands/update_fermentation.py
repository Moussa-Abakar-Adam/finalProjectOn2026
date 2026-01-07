from django.core.management.base import BaseCommand
from django.utils import timezone
from production.models import FermentationBatch, FermentationReading
from production.ai_integration import monitor_fermentation, detect_aging_anomaly
import logging

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Update fermentation progress and check for anomalies'
    
    def handle(self, *args, **options):
        self.stdout.write('Starting fermentation update...')
        
        try:
            # Update progress for all active batches
            active_batches = FermentationBatch.objects.filter(completed=False)
            
            for batch in active_batches:
                # Get current progress (calculated dynamically)
                current_progress = batch.progress
                
                # Check if batch should be completed based on progress and time
                elapsed_days = (timezone.now() - batch.start_date).days
                
                # Auto-complete very old batches
                if elapsed_days >= 60 and not batch.completed:
                    self.complete_batch(batch)
                    self.stdout.write(f'Auto-completed old batch {batch.id} after {elapsed_days} days')
                elif current_progress >= 100 and not batch.completed:
                    self.complete_batch(batch)
                    self.stdout.write(f'Completed batch {batch.id}: 100% progress')
                else:
                    # Just save to trigger any status updates
                    batch.save()
                    self.stdout.write(f'Updated batch {batch.id}: {current_progress}% progress, status: {batch.get_current_status_display()}')
            
            # Check for anomalies in recent readings
            self.check_anomalies()
            
            self.stdout.write(self.style.SUCCESS('Fermentation update completed successfully'))
            
        except Exception as e:
            logger.error(f"Error in fermentation update: {str(e)}")
            self.stdout.write(self.style.ERROR(f'Error: {str(e)}'))
    
    def complete_batch(self, batch):
        """Mark batch as completed and create wine product"""
        from inventory.models import WineProduct, InventoryTransaction
        
        batch.completed = True
        batch.end_date = timezone.now()
        batch.current_status = 'CP'
        
        # Only create wine product if not already created
        try:
            existing_wine = WineProduct.objects.filter(batch=batch).first()
            if not existing_wine:
                # Create wine product
                wine_yield = batch.grapes_used_kg * 0.7  # 70% yield conversion
                wine_product = WineProduct.objects.create(
                    name=f"Wine from Batch #{batch.id}",
                    wine_type='RD',  # Default to red, adjust based on grape type
                    vintage=timezone.now().year,
                    batch=batch,
                    quantity=wine_yield,
                    unit_price=0,  # Will be set later
                    min_stock_level=50
                )
                
                # Create inventory transaction
                InventoryTransaction.objects.create(
                    transaction_type='PRO',
                    product=wine_product,
                    quantity=wine_yield,
                    batch=batch,
                    notes=f"Wine production from fermentation batch #{batch.id}"
                )
        except Exception as e:
            print(f"Error creating wine product: {e}")
    
    def check_anomalies(self):
        """Check recent readings for anomalies"""
        # Get readings from the last hour
        one_hour_ago = timezone.now() - timezone.timedelta(hours=1)
        recent_readings = FermentationReading.objects.filter(
            timestamp__gte=one_hour_ago,
            corrected=False
        )
        
        for reading in recent_readings:
            # Check for basic anomalies
            temp_diff = abs(reading.temperature - reading.batch.target_temperature)
            humidity_diff = abs(reading.humidity - reading.batch.target_humidity)
            
            if temp_diff > 2.0 or humidity_diff > 10:
                reading.anomaly_detected = True
                reading.save()
                self.stdout.write(f'Anomaly detected in reading {reading.id} for batch {reading.batch_id}')
            
            # Use AI for additional anomaly detection
            ai_anomaly = monitor_fermentation(
                {
                    'temperature': reading.temperature,
                    'humidity': reading.humidity,
                    'sugar_content': reading.sugar_content
                },
                reading.batch.start_date
            )
            
            if ai_anomaly and not reading.anomaly_detected:
                reading.anomaly_detected = True
                reading.save()
                self.stdout.write(f'AI anomaly detected in reading {reading.id} for batch {reading.batch_id}')