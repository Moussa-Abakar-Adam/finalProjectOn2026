from datetime import timezone
from celery import shared_task
from production.models import FermentationBatch
import logging
logger = logging.getLogger(__name__)
@shared_task
def update_fermentation_progress():
    """Update fermentation progress and mark completed batches"""
    from production.models import FermentationBatch
    from inventory.models import StockAlert
    
    # Get active batches not completed
    active_batches = FermentationBatch.objects.filter(
        completed=False,
        end_date__isnull=True
    )
    
    for batch in active_batches:
        # Calculate progress (this uses the property method)
        current_progress = batch.progress
        
        # Check if progress reaches 100% and not already completed
        if current_progress >= 100 and not batch.completed:
            # Mark batch as completed
            batch.completed = True
            batch.current_status = 'CP'
            batch.end_date = timezone.now()
            batch.ready_for_wine_creation = True  # Flag for inventory
            batch.save()
            
            # Create alert for inventory manager
            StockAlert.objects.create(
                alert_type='batch_completed',
                message=f"Fermentation Batch #{batch.id} has completed. Please create wine product.",
                priority=2,  # Medium priority
                batch=batch  # Link to the batch
            )
            
            logger.info(f"Batch #{batch.id} marked as completed. Alert sent to inventory.")
    
    logger.info("Completed fermentation progress update")