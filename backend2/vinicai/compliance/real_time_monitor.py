"""
Real-time Compliance Monitoring Service
Monitors fermentation data and triggers compliance checks automatically
"""
from django.utils import timezone
from datetime import timedelta
from django.db.models.signals import post_save
from django.dispatch import receiver
from production.models import FermentationReading
from .fermentation_compliance import FermentationComplianceRules
from .models import ComplianceAlert, ComplianceCheck, ComplianceViolation
import logging

logger = logging.getLogger(__name__)


class RealTimeComplianceMonitor:
    """Real-time compliance monitoring service"""
    
    def __init__(self):
        self.compliance_engine = FermentationComplianceRules()
    
    def process_fermentation_reading(self, reading):
        """Process a new fermentation reading for compliance"""
        try:
            # Run real-time compliance check
            result = self.compliance_engine.check_real_time_compliance(reading)
            
            # Log the compliance check result
            logger.info(f"Compliance check for reading {reading.id}: {result}")
            
            # Generate alerts for critical violations
            if not result.get('compliant', True):
                self._handle_compliance_violations(reading, result)
            
            # Update batch compliance status
            self._update_batch_compliance_status(reading.batch)
            
            return result
            
        except Exception as e:
            logger.error(f"Error processing fermentation reading {reading.id}: {str(e)}")
            return {'error': str(e)}
    
    def _handle_compliance_violations(self, reading, compliance_result):
        """Handle compliance violations by creating alerts and notifications"""
        violations = compliance_result.get('violations', [])
        
        for violation in violations:
            # Create high-priority alert for critical violations
            if violation.get('severity') in ['critical', 'high']:
                alert = ComplianceAlert.objects.create(
                    alert_type='check_due',
                    priority='urgent' if violation.get('severity') == 'critical' else 'high',
                    title=f"Critical Compliance Issue: {violation.get('type', '').replace('_', ' ').title()}",
                    message=f"Batch #{reading.batch.id}: {violation.get('message', '')}",
                    alert_date=timezone.now(),
                    due_date=timezone.now() + timedelta(hours=1 if violation.get('severity') == 'critical' else 4),
                    is_acknowledged=False
                )
                
                logger.warning(f"Created critical compliance alert: {alert.title}")
    
    def _update_batch_compliance_status(self, batch):
        """Update overall compliance status for a batch"""
        try:
            # Get recent compliance checks for this batch
            recent_checks = ComplianceCheck.objects.filter(
                batch=batch,
                check_date__gte=timezone.now() - timedelta(hours=24)
            )
            
            # Calculate compliance metrics
            total_checks = recent_checks.count()
            failed_checks = recent_checks.filter(status='failed').count()
            
            if total_checks > 0:
                compliance_rate = ((total_checks - failed_checks) / total_checks) * 100
                
                # Log compliance status
                logger.info(f"Batch {batch.id} compliance rate: {compliance_rate:.1f}%")
                
                # Create alert if compliance rate is low
                if compliance_rate < 80:
                    ComplianceAlert.objects.get_or_create(
                        alert_type='check_due',
                        title=f"Low Compliance Rate - Batch #{batch.id}",
                        defaults={
                            'priority': 'high',
                            'message': f"Batch #{batch.id} has a compliance rate of {compliance_rate:.1f}%. Immediate attention required.",
                            'alert_date': timezone.now(),
                            'due_date': timezone.now() + timedelta(hours=2),
                            'is_acknowledged': False
                        }
                    )
        
        except Exception as e:
            logger.error(f"Error updating batch compliance status: {str(e)}")
    
    def check_overdue_compliance_items(self):
        """Check for overdue compliance items and create alerts"""
        try:
            # Check for overdue violations
            overdue_violations = ComplianceViolation.objects.filter(
                target_resolution_date__lt=timezone.now(),
                status__in=['open', 'investigating', 'corrective_action']
            )
            
            for violation in overdue_violations:
                alert, created = ComplianceAlert.objects.get_or_create(
                    alert_type='violation_overdue',
                    title=f"Overdue Violation Resolution",
                    defaults={
                        'priority': 'urgent',
                        'message': f"Violation resolution is overdue: {violation.description}",
                        'alert_date': timezone.now(),
                        'due_date': timezone.now() + timedelta(hours=1),
                        'violation': violation,
                        'is_acknowledged': False
                    }
                )
                
                if created:
                    logger.warning(f"Created overdue violation alert: {alert.title}")
            
            # Check for upcoming compliance deadlines
            upcoming_checks = ComplianceCheck.objects.filter(
                next_check_date__lte=timezone.now() + timedelta(hours=24),
                next_check_date__gte=timezone.now(),
                status='pending'
            )
            
            for check in upcoming_checks:
                alert, created = ComplianceAlert.objects.get_or_create(
                    alert_type='check_due',
                    title=f"Compliance Check Due Soon",
                    defaults={
                        'priority': 'medium',
                        'message': f"Compliance check due within 24 hours: {check.requirement.title}",
                        'alert_date': timezone.now(),
                        'due_date': check.next_check_date,
                        'compliance_check': check,
                        'is_acknowledged': False
                    }
                )
                
                if created:
                    logger.info(f"Created upcoming check alert: {alert.title}")
        
        except Exception as e:
            logger.error(f"Error checking overdue compliance items: {str(e)}")
    
    def generate_compliance_summary(self, batch_id=None):
        """Generate compliance summary for dashboard"""
        try:
            from django.db.models import Count, Q
            
            # Base queries
            checks_query = ComplianceCheck.objects.all()
            violations_query = ComplianceViolation.objects.all()
            
            if batch_id:
                checks_query = checks_query.filter(batch_id=batch_id)
                violations_query = violations_query.filter(compliance_check__batch_id=batch_id)
            
            # Calculate metrics
            total_checks = checks_query.count()
            passed_checks = checks_query.filter(status='passed').count()
            failed_checks = checks_query.filter(status='failed').count()
            pending_checks = checks_query.filter(status='pending').count()
            
            total_violations = violations_query.count()
            open_violations = violations_query.filter(
                status__in=['open', 'investigating', 'corrective_action']
            ).count()
            
            compliance_rate = (passed_checks / total_checks * 100) if total_checks > 0 else 0
            
            # Recent activity
            recent_checks = checks_query.order_by('-check_date')[:10]
            recent_violations = violations_query.order_by('-violation_date')[:10]
            
            summary = {
                'total_checks': total_checks,
                'passed_checks': passed_checks,
                'failed_checks': failed_checks,
                'pending_checks': pending_checks,
                'total_violations': total_violations,
                'open_violations': open_violations,
                'compliance_rate': round(compliance_rate, 1),
                'recent_checks': [
                    {
                        'id': check.id,
                        'requirement': check.requirement.title,
                        'status': check.status,
                        'check_date': check.check_date,
                        'batch_id': check.batch.id if check.batch else None
                    }
                    for check in recent_checks
                ],
                'recent_violations': [
                    {
                        'id': violation.id,
                        'description': violation.description,
                        'severity': violation.severity,
                        'status': violation.status,
                        'violation_date': violation.violation_date,
                        'batch_id': violation.compliance_check.batch.id if violation.compliance_check.batch else None
                    }
                    for violation in recent_violations
                ]
            }
            
            return summary
            
        except Exception as e:
            logger.error(f"Error generating compliance summary: {str(e)}")
            return {'error': str(e)}


# Global monitor instance
compliance_monitor = RealTimeComplianceMonitor()


@receiver(post_save, sender=FermentationReading)
def handle_new_fermentation_reading(sender, instance, created, **kwargs):
    """Signal handler for new fermentation readings"""
    if created:
        try:
            # Process the reading for compliance in the background
            compliance_monitor.process_fermentation_reading(instance)
        except Exception as e:
            logger.error(f"Error handling new fermentation reading: {str(e)}")


def run_scheduled_compliance_checks():
    """Function to be called by scheduled tasks (e.g., Celery)"""
    try:
        compliance_monitor.check_overdue_compliance_items()
        logger.info("Completed scheduled compliance checks")
    except Exception as e:
        logger.error(f"Error in scheduled compliance checks: {str(e)}")


def get_compliance_dashboard_data():
    """Get comprehensive compliance dashboard data"""
    try:
        return compliance_monitor.generate_compliance_summary()
    except Exception as e:
        logger.error(f"Error getting compliance dashboard data: {str(e)}")
        return {'error': str(e)}