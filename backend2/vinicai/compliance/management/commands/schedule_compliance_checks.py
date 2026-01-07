from django.core.management.base import BaseCommand
from compliance.compliance_engine import ComplianceEngine


class Command(BaseCommand):
    help = 'Auto-schedule compliance checks based on requirements'
    
    def handle(self, *args, **options):
        self.stdout.write('Scheduling compliance checks...')
        
        engine = ComplianceEngine()
        scheduled_count = engine.auto_schedule_checks()
        
        self.stdout.write(
            self.style.SUCCESS(f'Successfully scheduled {scheduled_count} compliance checks')
        )