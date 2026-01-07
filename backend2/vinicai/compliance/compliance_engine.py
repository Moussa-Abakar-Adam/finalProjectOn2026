"""
Compliance Engine - Core logic for automated compliance checking and evaluation
"""
from django.utils import timezone
from datetime import timedelta, date
from django.db.models import Count, Avg, Q
from .models import (
    ComplianceRequirement, ComplianceCheck, ComplianceViolation,
    ComplianceAlert, ComplianceMetric
)
import logging

logger = logging.getLogger(__name__)


class ComplianceEngine:
    """Core engine for compliance automation and evaluation"""
    
    def __init__(self):
        self.rules = self._load_compliance_rules()
    
    def _load_compliance_rules(self):
        """Load compliance rules and thresholds"""
        return {
            'temperature_limits': {
                'fermentation_min': 15.0,
                'fermentation_max': 30.0,
                'storage_min': 10.0,
                'storage_max': 18.0
            },
            'humidity_limits': {
                'fermentation_min': 60.0,
                'fermentation_max': 80.0,
                'storage_min': 50.0,
                'storage_max': 70.0
            },
            'quality_thresholds': {
                'min_brix': 18.0,
                'max_brix': 28.0,
                'min_ph': 3.0,
                'max_ph': 4.0
            },
            'documentation_retention': {
                'production_records': 365 * 5,  # 5 years
                'quality_tests': 365 * 3,       # 3 years
                'inspection_reports': 365 * 7   # 7 years
            }
        }
    
    def evaluate_check(self, compliance_check):
        """Evaluate a compliance check and determine pass/fail status"""
        try:
            requirement = compliance_check.requirement
            result = {
                'status': 'passed',
                'severity': 'low',
                'description': 'Compliance check passed',
                'recommendations': []
            }
            
            # Temperature compliance
            if requirement.category == 'production' and 'temperature' in requirement.title.lower():
                result = self._evaluate_temperature_compliance(compliance_check)
            
            # Humidity compliance
            elif requirement.category == 'production' and 'humidity' in requirement.title.lower():
                result = self._evaluate_humidity_compliance(compliance_check)
            
            # Quality compliance
            elif requirement.category == 'quality':
                result = self._evaluate_quality_compliance(compliance_check)
            
            # Documentation compliance
            elif requirement.category == 'documentation':
                result = self._evaluate_documentation_compliance(compliance_check)
            
            # Storage compliance
            elif requirement.category == 'storage':
                result = self._evaluate_storage_compliance(compliance_check)
            
            # Environmental compliance
            elif requirement.category == 'environmental':
                result = self._evaluate_environmental_compliance(compliance_check)
            
            # Update check status based on evaluation
            if result['status'] == 'failed':
                compliance_check.status = 'failed'
            else:
                compliance_check.status = 'passed'
            
            compliance_check.save()
            
            return result
            
        except Exception as e:
            logger.error(f"Error evaluating compliance check {compliance_check.id}: {str(e)}")
            return {
                'status': 'failed',
                'severity': 'high',
                'description': f'Error during evaluation: {str(e)}',
                'recommendations': ['Manual review required']
            }
    
    def _evaluate_temperature_compliance(self, check):
        """Evaluate temperature-related compliance"""
        measured_value = check.measured_value
        requirement = check.requirement
        
        if measured_value is None:
            return {
                'status': 'failed',
                'severity': 'high',
                'description': 'No temperature measurement provided',
                'recommendations': ['Provide temperature reading']
            }
        
        # Check against requirement limits
        if requirement.min_value and measured_value < requirement.min_value:
            return {
                'status': 'failed',
                'severity': 'high',
                'description': f'Temperature {measured_value}°C below minimum {requirement.min_value}°C',
                'recommendations': ['Increase temperature', 'Check heating system']
            }
        
        if requirement.max_value and measured_value > requirement.max_value:
            return {
                'status': 'failed',
                'severity': 'high',
                'description': f'Temperature {measured_value}°C above maximum {requirement.max_value}°C',
                'recommendations': ['Reduce temperature', 'Check cooling system']
            }
        
        return {
            'status': 'passed',
            'severity': 'low',
            'description': f'Temperature {measured_value}°C within acceptable range',
            'recommendations': []
        }
    
    def _evaluate_humidity_compliance(self, check):
        """Evaluate humidity-related compliance"""
        measured_value = check.measured_value
        requirement = check.requirement
        
        if measured_value is None:
            return {
                'status': 'failed',
                'severity': 'medium',
                'description': 'No humidity measurement provided',
                'recommendations': ['Provide humidity reading']
            }
        
        if requirement.min_value and measured_value < requirement.min_value:
            return {
                'status': 'failed',
                'severity': 'medium',
                'description': f'Humidity {measured_value}% below minimum {requirement.min_value}%',
                'recommendations': ['Increase humidity', 'Check humidification system']
            }
        
        if requirement.max_value and measured_value > requirement.max_value:
            return {
                'status': 'failed',
                'severity': 'medium',
                'description': f'Humidity {measured_value}% above maximum {requirement.max_value}%',
                'recommendations': ['Reduce humidity', 'Check ventilation system']
            }
        
        return {
            'status': 'passed',
            'severity': 'low',
            'description': f'Humidity {measured_value}% within acceptable range',
            'recommendations': []
        }
    
    def _evaluate_quality_compliance(self, check):
        """Evaluate quality-related compliance"""
        # This would integrate with quality test results
        # For now, basic evaluation based on measured value
        measured_value = check.measured_value
        requirement = check.requirement
        
        if measured_value is None:
            return {
                'status': 'requires_action',
                'severity': 'medium',
                'description': 'Quality measurement required',
                'recommendations': ['Conduct quality test']
            }
        
        # Evaluate against requirement thresholds
        if requirement.min_value and measured_value < requirement.min_value:
            return {
                'status': 'failed',
                'severity': requirement.severity,
                'description': f'Quality metric {measured_value} below required minimum {requirement.min_value}',
                'recommendations': ['Review production process', 'Investigate quality issues']
            }
        
        return {
            'status': 'passed',
            'severity': 'low',
            'description': 'Quality requirements met',
            'recommendations': []
        }
    
    def _evaluate_documentation_compliance(self, check):
        """Evaluate documentation compliance"""
        # Check if required documents are present
        required_docs = check.requirement.required_documentation
        evidence_files = check.evidence_files
        
        if not evidence_files and required_docs:
            return {
                'status': 'failed',
                'severity': 'high',
                'description': 'Required documentation missing',
                'recommendations': [f'Provide: {", ".join(required_docs)}']
            }
        
        return {
            'status': 'passed',
            'severity': 'low',
            'description': 'Documentation requirements met',
            'recommendations': []
        }
    
    def _evaluate_storage_compliance(self, check):
        """Evaluate storage compliance"""
        # Similar to temperature/humidity but for storage conditions
        return self._evaluate_temperature_compliance(check)
    
    def _evaluate_environmental_compliance(self, check):
        """Evaluate environmental compliance"""
        # Environmental regulations compliance
        return {
            'status': 'passed',
            'severity': 'low',
            'description': 'Environmental compliance check passed',
            'recommendations': []
        }
    
    def generate_compliance_alerts(self):
        """Generate alerts for upcoming compliance deadlines"""
        alerts_created = 0
        
        try:
            # Check for overdue compliance checks
            overdue_checks = ComplianceCheck.objects.filter(
                next_check_date__lt=timezone.now(),
                status='pending'
            )
            
            for check in overdue_checks:
                alert, created = ComplianceAlert.objects.get_or_create(
                    alert_type='check_due',
                    compliance_check=check,
                    defaults={
                        'priority': 'high',
                        'title': f'Overdue: {check.requirement.title}',
                        'message': f'Compliance check for {check.requirement.title} is overdue',
                        'alert_date': timezone.now(),
                        'due_date': check.next_check_date
                    }
                )
                if created:
                    alerts_created += 1
            
            # Check for upcoming compliance checks (next 7 days)
            upcoming_checks = ComplianceCheck.objects.filter(
                next_check_date__gte=timezone.now(),
                next_check_date__lte=timezone.now() + timedelta(days=7),
                status='pending'
            )
            
            for check in upcoming_checks:
                alert, created = ComplianceAlert.objects.get_or_create(
                    alert_type='check_due',
                    compliance_check=check,
                    defaults={
                        'priority': 'medium',
                        'title': f'Upcoming: {check.requirement.title}',
                        'message': f'Compliance check for {check.requirement.title} due soon',
                        'alert_date': timezone.now(),
                        'due_date': check.next_check_date
                    }
                )
                if created:
                    alerts_created += 1
            
            # Check for expiring documents
            from .models import ComplianceDocument
            expiring_docs = ComplianceDocument.objects.filter(
                expiry_date__lte=timezone.now().date() + timedelta(days=30),
                expiry_date__gte=timezone.now().date(),
                is_active=True
            )
            
            for doc in expiring_docs:
                days_until_expiry = (doc.expiry_date - timezone.now().date()).days
                priority = 'urgent' if days_until_expiry <= 7 else 'high' if days_until_expiry <= 14 else 'medium'
                
                alert, created = ComplianceAlert.objects.get_or_create(
                    alert_type='document_expiry',
                    document=doc,
                    defaults={
                        'priority': priority,
                        'title': f'Document Expiring: {doc.title}',
                        'message': f'Document {doc.document_number} expires in {days_until_expiry} days',
                        'alert_date': timezone.now(),
                        'due_date': timezone.make_aware(
                            timezone.datetime.combine(doc.expiry_date, timezone.datetime.min.time())
                        )
                    }
                )
                if created:
                    alerts_created += 1
            
            # Check for overdue violation resolutions
            overdue_violations = ComplianceViolation.objects.filter(
                target_resolution_date__lt=timezone.now(),
                status__in=['open', 'investigating', 'corrective_action']
            )
            
            for violation in overdue_violations:
                alert, created = ComplianceAlert.objects.get_or_create(
                    alert_type='violation_overdue',
                    violation=violation,
                    defaults={
                        'priority': 'urgent',
                        'title': f'Overdue Violation: {violation.compliance_check.requirement.title}',
                        'message': f'Violation resolution is overdue',
                        'alert_date': timezone.now(),
                        'due_date': violation.target_resolution_date
                    }
                )
                if created:
                    alerts_created += 1
            
            logger.info(f"Generated {alerts_created} compliance alerts")
            return alerts_created
            
        except Exception as e:
            logger.error(f"Error generating compliance alerts: {str(e)}")
            return 0
    
    def calculate_period_metrics(self, start_date, end_date):
        """Calculate compliance metrics for a given period"""
        try:
            start_date = timezone.datetime.strptime(start_date, '%Y-%m-%d').date()
            end_date = timezone.datetime.strptime(end_date, '%Y-%m-%d').date()
            
            # Get checks in the period
            period_checks = ComplianceCheck.objects.filter(
                check_date__gte=start_date,
                check_date__lte=end_date
            )
            
            total_checks = period_checks.count()
            passed_checks = period_checks.filter(status='passed').count()
            failed_checks = period_checks.filter(status='failed').count()
            
            # Calculate compliance rate
            compliance_rate = (passed_checks / total_checks * 100) if total_checks > 0 else 0
            
            # Get violations in the period
            period_violations = ComplianceViolation.objects.filter(
                violation_date__gte=start_date,
                violation_date__lte=end_date
            )
            
            total_violations = period_violations.count()
            resolved_violations = period_violations.filter(status='closed').count()
            
            # Calculate average resolution time
            resolved_with_dates = period_violations.filter(
                status='closed',
                actual_resolution_date__isnull=False
            )
            
            avg_resolution_days = 0
            if resolved_with_dates.exists():
                total_resolution_time = sum([
                    (v.actual_resolution_date - v.violation_date).days
                    for v in resolved_with_dates
                ])
                avg_resolution_days = total_resolution_time / resolved_with_dates.count()
            
            # Calculate cost impact
            total_cost = sum([
                v.actual_cost or v.estimated_cost or 0
                for v in period_violations
            ])
            
            metrics = {
                'period': {
                    'start_date': start_date,
                    'end_date': end_date
                },
                'compliance_rate': round(compliance_rate, 2),
                'total_checks': total_checks,
                'passed_checks': passed_checks,
                'failed_checks': failed_checks,
                'total_violations': total_violations,
                'resolved_violations': resolved_violations,
                'avg_resolution_days': round(avg_resolution_days, 1),
                'total_cost_impact': float(total_cost)
            }
            
            # Save metrics to database
            ComplianceMetric.objects.create(
                metric_type='compliance_rate',
                period_start=start_date,
                period_end=end_date,
                value=compliance_rate,
                target_value=95.0,
                unit='percentage'
            )
            
            ComplianceMetric.objects.create(
                metric_type='violation_count',
                period_start=start_date,
                period_end=end_date,
                value=total_violations,
                unit='count'
            )
            
            ComplianceMetric.objects.create(
                metric_type='resolution_time',
                period_start=start_date,
                period_end=end_date,
                value=avg_resolution_days,
                target_value=30.0,
                unit='days'
            )
            
            ComplianceMetric.objects.create(
                metric_type='cost_impact',
                period_start=start_date,
                period_end=end_date,
                value=float(total_cost),
                unit='currency'
            )
            
            return metrics
            
        except Exception as e:
            logger.error(f"Error calculating compliance metrics: {str(e)}")
            return {}
    
    def auto_schedule_checks(self):
        """Automatically schedule compliance checks based on requirements"""
        scheduled_count = 0
        
        try:
            # Get requirements that need checks scheduled
            requirements = ComplianceRequirement.objects.filter(
                is_mandatory=True,
                effective_date__lte=timezone.now().date()
            )
            
            for requirement in requirements:
                # Check if there's a recent check
                last_check = ComplianceCheck.objects.filter(
                    requirement=requirement
                ).order_by('-check_date').first()
                
                should_schedule = False
                next_check_date = timezone.now()
                
                if not last_check:
                    # No previous check, schedule immediately
                    should_schedule = True
                else:
                    # Check if it's time for next check
                    days_since_check = (timezone.now().date() - last_check.check_date.date()).days
                    if days_since_check >= requirement.inspection_frequency_days:
                        should_schedule = True
                        next_check_date = last_check.check_date + timedelta(
                            days=requirement.inspection_frequency_days
                        )
                
                if should_schedule:
                    # Create pending compliance check
                    ComplianceCheck.objects.create(
                        requirement=requirement,
                        check_date=next_check_date,
                        status='pending',
                        next_check_date=next_check_date + timedelta(
                            days=requirement.inspection_frequency_days
                        )
                    )
                    scheduled_count += 1
            
            logger.info(f"Auto-scheduled {scheduled_count} compliance checks")
            return scheduled_count
            
        except Exception as e:
            logger.error(f"Error auto-scheduling compliance checks: {str(e)}")
            return 0