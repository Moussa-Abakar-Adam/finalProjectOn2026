from django.utils import timezone
from django.db.models import Q
from datetime import timedelta
import logging
from .models import ComplianceCheck, ComplianceViolation, ComplianceAlert, ComplianceRequirement
from production.models import FermentationBatch, FermentationReading

logger = logging.getLogger(__name__)

class AutomatedComplianceMonitor:
    """Automated compliance monitoring system"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
    
    def monitor_all_batches(self):
        """Monitor compliance for all active fermentation batches"""
        active_batches = FermentationBatch.objects.filter(completed=False)
        
        for batch in active_batches:
            self.monitor_batch_compliance(batch)
    
    def monitor_batch_compliance(self, batch):
        """Monitor compliance for a specific batch"""
        try:
            # Get latest reading
            latest_reading = batch.readings.order_by('-timestamp').first()
            if not latest_reading:
                return
            
            # Check temperature compliance
            self._check_temperature_compliance(batch, latest_reading)
            
            # Check humidity compliance
            self._check_humidity_compliance(batch, latest_reading)
            
            # Check pH compliance
            if latest_reading.ph_level:
                self._check_ph_compliance(batch, latest_reading)
            
            # Check sugar progression
            self._check_sugar_progression(batch, latest_reading)
            
            # Update reading compliance status
            latest_reading.compliance_status = 'checked'
            latest_reading.save()
            
        except Exception as e:
            self.logger.error(f"Error monitoring batch {batch.id}: {str(e)}")
    
    def _check_temperature_compliance(self, batch, reading):
        """Check temperature compliance based on wine type"""
        temp_limits = batch.get_temperature_limits()
        
        # Get or create temperature requirement
        temp_requirement = self._get_temperature_requirement(batch.wine_type)
        if not temp_requirement:
            return
        
        # Create compliance check
        check = ComplianceCheck.objects.create(
            requirement=temp_requirement,
            batch=batch,
            measured_value=reading.temperature,
            status='passed' if temp_limits['min'] <= reading.temperature <= temp_limits['max'] else 'failed'
        )
        
        # Create violation if failed
        if check.status == 'failed':
            expected_range = f"{temp_limits['min']}-{temp_limits['max']}°C"
            self._create_violation(
                check,
                f"Temperature {reading.temperature}°C outside acceptable range {expected_range} for {batch.get_wine_type_display()}",
                'major' if abs(reading.temperature - ((temp_limits['min'] + temp_limits['max']) / 2)) > 5 else 'minor',
                parameter_name='Temperature',
                expected_range=expected_range
            )
    
    def _check_humidity_compliance(self, batch, reading):
        """Check humidity compliance"""
        humidity_requirement = self._get_humidity_requirement()
        if not humidity_requirement:
            return
        
        check = ComplianceCheck.objects.create(
            requirement=humidity_requirement,
            batch=batch,
            measured_value=reading.humidity,
            status='passed' if 60 <= reading.humidity <= 80 else 'failed'
        )
        
        if check.status == 'failed':
            expected_range = "60-80%"
            self._create_violation(
                check,
                f"Humidity {reading.humidity}% outside acceptable range {expected_range}",
                'major' if reading.humidity < 50 or reading.humidity > 90 else 'minor',
                parameter_name='Humidity',
                expected_range=expected_range
            )
    
    def _check_ph_compliance(self, batch, reading):
        """Check pH compliance based on wine type"""
        ph_limits = batch.get_ph_limits()
        ph_requirement = self._get_ph_requirement()
        if not ph_requirement:
            return
        
        check = ComplianceCheck.objects.create(
            requirement=ph_requirement,
            batch=batch,
            measured_value=reading.ph_level,
            status='passed' if ph_limits['min'] <= reading.ph_level <= ph_limits['max'] else 'failed'
        )
        
        if check.status == 'failed':
            expected_range = f"{ph_limits['min']}-{ph_limits['max']}"
            self._create_violation(
                check,
                f"pH {reading.ph_level} outside acceptable range {expected_range} for {batch.get_wine_type_display()}",
                'major',
                parameter_name='pH Level',
                expected_range=expected_range
            )
    
    def _check_sugar_progression(self, batch, reading):
        """Check sugar progression compliance"""
        if not reading.sugar_content:
            return
        
        sugar_requirement = self._get_sugar_requirement()
        if not sugar_requirement:
            return
        
        # Check if sugar is progressing correctly
        is_progressing = reading.check_sugar_progression()
        
        check = ComplianceCheck.objects.create(
            requirement=sugar_requirement,
            batch=batch,
            measured_value=reading.sugar_content,
            status='passed' if is_progressing else 'failed',
            notes=f"Sugar progression check - Current: {reading.sugar_content} Brix"
        )
        
        if check.status == 'failed':
            expected_range = "Decreasing trend expected"
            self._create_violation(
                check,
                f"Sugar content not decreasing as expected - Current: {reading.sugar_content} Brix",
                'minor',
                parameter_name='Sugar Content Progression',
                expected_range=expected_range
            )
    
    def _create_violation(self, check, description, severity, parameter_name=None, expected_range=None):
        """Create a compliance violation with detailed information"""
        # Enhanced description with detailed information
        detailed_description = {
            'description': description,
            'actual_value': check.measured_value,
            'parameter_failed': parameter_name or check.requirement.title,
            'expected_range': expected_range or 'See requirement specification',
            'batch_id': check.batch.id if check.batch else None,
            'process_type': check.batch.get_current_status_display() if check.batch else None,
            'timestamp': timezone.now().isoformat(),
            'wine_type': check.batch.wine_type if check.batch else None
        }
        
        violation = ComplianceViolation.objects.create(
            compliance_check=check,
            severity=severity,
            description=description,
            root_cause=f"Parameter '{parameter_name or check.requirement.title}' value {check.measured_value} outside acceptable range",
            target_resolution_date=timezone.now() + timedelta(days=7 if severity == 'minor' else 3),
            estimated_cost=100 if severity == 'minor' else 500  # Estimated impact cost
        )
        
        # Create alert for violation
        ComplianceAlert.objects.create(
            alert_type='violation_overdue',
            priority='high' if severity == 'major' else 'medium',
            title=f"Compliance Violation - Batch #{check.batch.id}",
            message=f"{description}. Actual: {check.measured_value}, Expected: {expected_range or 'within limits'}",
            violation=violation,
            alert_date=timezone.now(),
            due_date=violation.target_resolution_date
        )
        
        return violation
    
    def _get_temperature_requirement(self, wine_type):
        """Get temperature requirement based on wine type"""
        try:
            if wine_type == 'white':
                return ComplianceRequirement.objects.get(requirement_code='FQS-TEMP-002')
            else:
                return ComplianceRequirement.objects.get(requirement_code='FQS-TEMP-001')
        except ComplianceRequirement.DoesNotExist:
            return None
    
    def _get_humidity_requirement(self):
        """Get humidity requirement"""
        try:
            return ComplianceRequirement.objects.get(requirement_code='FQS-HUM-001')
        except ComplianceRequirement.DoesNotExist:
            return None
    
    def _get_ph_requirement(self):
        """Get pH requirement"""
        try:
            return ComplianceRequirement.objects.get(requirement_code='CCC-PH-001')
        except ComplianceRequirement.DoesNotExist:
            return None
    
    def _get_sugar_requirement(self):
        """Get sugar progression requirement"""
        try:
            return ComplianceRequirement.objects.get(requirement_code='FQS-SUG-001')
        except ComplianceRequirement.DoesNotExist:
            return None
    
    def generate_compliance_alerts(self):
        """Generate alerts for upcoming compliance deadlines"""
        # Check for overdue compliance checks
        overdue_checks = ComplianceCheck.objects.filter(
            next_check_date__lt=timezone.now(),
            status__in=['pending', 'in_progress']
        )
        
        for check in overdue_checks:
            ComplianceAlert.objects.get_or_create(
                alert_type='check_due',
                compliance_check=check,
                defaults={
                    'priority': 'high',
                    'title': f"Overdue Compliance Check - {check.requirement.title}",
                    'message': f"Compliance check for {check.requirement.title} is overdue",
                    'alert_date': timezone.now(),
                    'due_date': check.next_check_date
                }
            )
    
    def calculate_compliance_metrics(self):
        """Calculate compliance metrics for dashboard"""
        now = timezone.now()
        last_30_days = now - timedelta(days=30)
        
        # Total checks in last 30 days
        total_checks = ComplianceCheck.objects.filter(
            check_date__gte=last_30_days
        ).count()
        
        # Passed checks
        passed_checks = ComplianceCheck.objects.filter(
            check_date__gte=last_30_days,
            status='passed'
        ).count()
        
        # Compliance rate
        compliance_rate = (passed_checks / total_checks * 100) if total_checks > 0 else 0
        
        # Open violations
        open_violations = ComplianceViolation.objects.filter(
            status__in=['open', 'investigating', 'corrective_action']
        ).count()
        
        # Recent alerts
        recent_alerts = ComplianceAlert.objects.filter(
            is_acknowledged=False,
            alert_date__gte=last_30_days
        ).count()
        
        return {
            'compliance_rate': round(compliance_rate, 1),
            'total_checks': total_checks,
            'passed_checks': passed_checks,
            'failed_checks': total_checks - passed_checks,
            'open_violations': open_violations,
            'recent_alerts': recent_alerts
        }

# Global monitor instance
compliance_monitor = AutomatedComplianceMonitor()