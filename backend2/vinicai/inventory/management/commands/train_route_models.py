# management/commands/train_route_models.py
from django.core.management.base import BaseCommand
from inventory.ml_services import train_route_model

class Command(BaseCommand):
    help = 'Train the route prediction models'
    
    def add_arguments(self, parser):
        parser.add_argument(
            '--region',
            type=str,
            default='default',
            help='Region to train models for (default: default)'
        )
    
    def handle(self, *args, **options):
        region = options['region']
        self.stdout.write(f"Training route models for region: {region}")
        
        try:
            time_mae, cost_mae = train_route_model(region)
            self.stdout.write(
                self.style.SUCCESS(
                    f"Models trained successfully for {region}. "
                    f"Time MAE: {time_mae:.2f}, Cost MAE: {cost_mae:.2f}"
                )
            )
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f"Failed to train models: {str(e)}")
            )