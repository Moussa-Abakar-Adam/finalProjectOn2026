from django.core.management.base import BaseCommand
from django.utils import timezone
from production.models import FermentationBatch
import logging

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Fix fermentation batches stuck at low progress percentages'
    
    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be updated without making changes',
        )
        parser.add_argument(
            '--batch-id',
            type=int,
            help='Fix specific batch by ID',
        )
    
    def handle(self, *args, **options):
        self.stdout.write('Starting stuck batch fix...')
        
        try:
            # Get batches to fix
            if options['batch_id']:
                batches = FermentationBatch.objects.filter(id=options['batch_id'])
            else:
                # Find batches that are likely stuck
                batches = FermentationBatch.objects.filter(
                    completed=False,
                    current_status='PR'  # Primary fermentation
                ).exclude(
                    start_date__gte=timezone.now() - timezone.timedelta(days=1)  # Exclude very recent batches
                )
            
            if not batches.exists():
                self.stdout.write(self.style.WARNING('No stuck batches found'))
                return
            
            fixed_count = 0
            for batch in batches:
                days_elapsed = (timezone.now() - batch.start_date).days
                current_progress = batch.progress
                
                self.stdout.write(f'Batch {batch.id}: {days_elapsed} days old, {current_progress}% progress')
                
                # Determine what action to take
                action_taken = None
                
                if days_elapsed >= 30:
                    # Very old batch - complete it
                    if not options['dry_run']:
                        batch.completed = True
                        batch.current_status = 'CP'
                        batch.end_date = timezone.now()
                        batch.save()
                    action_taken = 'COMPLETED (too old)'
                    
                elif days_elapsed >= 21:
                    # Move to aging
                    if not options['dry_run']:
                        batch.current_status = 'AG'
                        batch.save()
                    action_taken = 'MOVED TO AGING'
                    
                elif days_elapsed >= 14:
                    # Move to malolactic
                    if not options['dry_run']:
                        batch.current_status = 'ML'
                        batch.save()
                    action_taken = 'MOVED TO MALOLACTIC'
                    
                elif days_elapsed >= 7 and current_progress < 50:
                    # Force progress update for primary
                    if not options['dry_run']:
                        # The progress property will now calculate correctly
                        # Just trigger a save to update any cached values
                        batch.save()
                    action_taken = 'PROGRESS RECALCULATED'
                
                if action_taken:
                    fixed_count += 1
                    status = 'WOULD BE' if options['dry_run'] else 'WAS'
                    self.stdout.write(
                        self.style.SUCCESS(f'  -> Batch {batch.id} {status} {action_taken}')
                    )
                else:
                    self.stdout.write(f'  -> Batch {batch.id} - No action needed')
            
            if options['dry_run']:
                self.stdout.write(
                    self.style.WARNING(f'DRY RUN: {fixed_count} batches would be fixed')
                )
            else:
                self.stdout.write(
                    self.style.SUCCESS(f'Fixed {fixed_count} stuck batches')
                )
            
        except Exception as e:
            logger.error(f"Error fixing stuck batches: {str(e)}")
            self.stdout.write(self.style.ERROR(f'Error: {str(e)}'))
    
    def get_batch_info(self, batch):
        """Get detailed info about a batch"""
        days_elapsed = (timezone.now() - batch.start_date).days
        progress = batch.progress
        
        return {
            'id': batch.id,
            'status': batch.current_status,
            'days_elapsed': days_elapsed,
            'progress': progress,
            'completed': batch.completed,
            'wine_type': batch.wine_type,
            'grape_variety': batch.grape_variety
        }