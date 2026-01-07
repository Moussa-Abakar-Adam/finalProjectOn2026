from django.core.management.base import BaseCommand
from compliance.compliance_engine import ComplianceEngine


class Command(BaseCommand):
    help = 'Generate compliance alerts for upcoming deadlines and overdue items'
    
    def handle(self, *args, **options):
        self.stdout.write('Generating compliance alerts...')
        
        engine = ComplianceEngine()
        alerts_created = engine.generate_compliance_alerts()
        
        self.stdout.write(
            self.style.SUCCESS(f'Successfully generated {alerts_created} compliance alerts')
        )