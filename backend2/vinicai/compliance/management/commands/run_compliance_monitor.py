from django.core.management.base import BaseCommand
from django.utils import timezone
from compliance.automated_monitor import compliance_monitor
import time
import logging

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Run automated compliance monitoring'

    def add_arguments(self, parser):
        parser.add_argument(
            '--interval',
            type=int,
            default=300,  # 5 minutes
            help='Monitoring interval in seconds (default: 300)'
        )
        parser.add_argument(
            '--once',
            action='store_true',
            help='Run monitoring once and exit'
        )

    def handle(self, *args, **options):
        interval = options['interval']
        run_once = options['once']
        
        self.stdout.write(f'Starting compliance monitoring (interval: {interval}s)')
        
        if run_once:
            self._run_monitoring_cycle()
            self.stdout.write('Monitoring cycle completed')
        else:
            try:
                while True:
                    self._run_monitoring_cycle()
                    if interval > 0:
                        time.sleep(interval)
                    else:
                        break
            except KeyboardInterrupt:
                self.stdout.write('Monitoring stopped by user')
    
    def _run_monitoring_cycle(self):
        """Run a single monitoring cycle"""
        try:
            self.stdout.write(f'Running compliance monitoring at {timezone.now()}')
            
            # Monitor all active batches
            compliance_monitor.monitor_all_batches()
            
            # Generate compliance alerts
            compliance_monitor.generate_compliance_alerts()
            
            self.stdout.write('Compliance monitoring cycle completed successfully')
            
        except Exception as e:
            logger.error(f'Error in compliance monitoring cycle: {str(e)}')
            self.stdout.write(f'Error: {str(e)}')