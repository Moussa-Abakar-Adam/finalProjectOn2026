from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Avg, Q
from django.utils import timezone
from datetime import timedelta, date
from .models import (
    RegulatoryFramework, ComplianceRequirement, ComplianceCheck,
    ComplianceViolation, AuditTrail, ComplianceDocument,
    ComplianceAlert, ComplianceMetric
)
from .serializers import (
    RegulatoryFrameworkSerializer, ComplianceRequirementSerializer,
    ComplianceCheckSerializer, ComplianceViolationSerializer,
    AuditTrailSerializer, ComplianceDocumentSerializer,
    ComplianceAlertSerializer, ComplianceMetricSerializer,
    ComplianceDashboardSerializer
)
from users.permissions import IsAdmin, IsProductionManager
from .compliance_engine import ComplianceEngine
from .fermentation_compliance import FermentationComplianceRules
from .automated_monitor import compliance_monitor
from .compliance_calculator import compliance_calculator
import logging

logger = logging.getLogger(__name__)


class RegulatoryFrameworkViewSet(viewsets.ModelViewSet):
    queryset = RegulatoryFramework.objects.all()
    serializer_class = RegulatoryFrameworkSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'code', 'country', 'authority']
    ordering_fields = ['name', 'country', 'created_at']
    ordering = ['name']


class ComplianceRequirementViewSet(viewsets.ModelViewSet):
    queryset = ComplianceRequirement.objects.select_related('framework').all()
    serializer_class = ComplianceRequirementSerializer
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['title', 'requirement_code', 'framework__name']
    ordering_fields = ['title', 'category', 'severity', 'effective_date']
    ordering = ['-effective_date']


class ComplianceCheckViewSet(viewsets.ModelViewSet):
    queryset = ComplianceCheck.objects.select_related(
        'requirement__framework', 'checked_by', 'verified_by',
        'vineyard', 'harvest', 'batch'
    ).all()
    serializer_class = ComplianceCheckSerializer
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['requirement__title', 'notes', 'checked_by__username']
    ordering_fields = ['check_date', 'status', 'requirement__severity']
    ordering = ['-check_date']


class ComplianceViolationViewSet(viewsets.ModelViewSet):
    queryset = ComplianceViolation.objects.select_related(
        'compliance_check__requirement__framework',
        'reported_by', 'assigned_to'
    ).all()
    serializer_class = ComplianceViolationSerializer
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['description', 'root_cause', 'corrective_actions']
    ordering_fields = ['violation_date', 'severity', 'status', 'target_resolution_date']
    ordering = ['-violation_date']

    @action(detail=True, methods=['post'])
    def resolve(self, request, pk=None):
        """Mark violation as resolved"""
        violation = self.get_object()
        
        violation.status = 'closed'
        violation.actual_resolution_date = timezone.now()
        violation.corrective_actions = request.data.get('corrective_actions', violation.corrective_actions)
        violation.preventive_actions = request.data.get('preventive_actions', violation.preventive_actions)
        violation.actual_cost = request.data.get('actual_cost', violation.actual_cost)
        violation.save()
        
        return Response({'status': 'Violation resolved successfully'})


class ComplianceAlertViewSet(viewsets.ModelViewSet):
    queryset = ComplianceAlert.objects.select_related('acknowledged_by').all()
    serializer_class = ComplianceAlertSerializer
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['title', 'message']
    ordering_fields = ['alert_date', 'due_date', 'priority']
    ordering = ['-alert_date']

    @action(detail=True, methods=['post'])
    def acknowledge(self, request, pk=None):
        """Acknowledge an alert"""
        alert = self.get_object()
        alert.is_acknowledged = True
        alert.acknowledged_by = request.user
        alert.acknowledged_at = timezone.now()
        alert.save()
        
        return Response({'status': 'Alert acknowledged successfully'})


class ComplianceDocumentViewSet(viewsets.ModelViewSet):
    queryset = ComplianceDocument.objects.select_related('created_by', 'approved_by').all()
    serializer_class = ComplianceDocumentSerializer
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]


class ComplianceMetricViewSet(viewsets.ModelViewSet):
    queryset = ComplianceMetric.objects.select_related('framework', 'calculated_by').all()
    serializer_class = ComplianceMetricSerializer
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]


class ComplianceDashboardViewSet(viewsets.ViewSet):
    """Compliance dashboard data"""
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    
    def list(self, request):
        """Get compliance dashboard data"""
        try:
            # Use the enhanced compliance calculator for accurate data
            dashboard_data = compliance_calculator.get_detailed_compliance_summary()
            
            # Add basic dashboard metrics
            basic_data = self._get_basic_dashboard_data()
            dashboard_data.update(basic_data)
            
            # Enhance with additional data
            additional_data = self._get_additional_dashboard_data()
            dashboard_data.update(additional_data)
            
            return Response(dashboard_data)
            
        except Exception as e:
            logger.error(f"Error generating compliance dashboard: {str(e)}")
            # Fallback to basic data with calculated compliance rate
            fallback_data = self._get_basic_dashboard_data()
            fallback_data['compliance_rate'] = compliance_calculator.calculate_overall_compliance_rate()
            return Response(fallback_data)
    
    def _get_basic_dashboard_data(self):
        """Get basic dashboard data as fallback"""
        # Basic counts
        total_requirements = ComplianceRequirement.objects.filter(is_mandatory=True).count()
        active_checks = ComplianceCheck.objects.filter(
            check_date__gte=timezone.now() - timedelta(days=30)
        ).count()
        pending_checks = ComplianceCheck.objects.filter(status='pending').count()
        failed_checks = ComplianceCheck.objects.filter(status='failed').count()
        
        # Violations
        open_violations = ComplianceViolation.objects.filter(
            status__in=['open', 'investigating', 'corrective_action']
        ).count()
        overdue_violations = ComplianceViolation.objects.filter(
            target_resolution_date__lt=timezone.now(),
            status__in=['open', 'investigating', 'corrective_action']
        ).count()
        
        # Compliance rate using the calculator
        compliance_rate = compliance_calculator.calculate_overall_compliance_rate(30)
        
        # Get actual check counts
        total_checks = ComplianceCheck.objects.filter(
            check_date__gte=timezone.now() - timedelta(days=30)
        ).count()
        compliant_checks = ComplianceCheck.objects.filter(
            check_date__gte=timezone.now() - timedelta(days=30),
            status='compliant'
        ).count()
        
        return {
            'total_requirements': total_requirements,
            'active_checks': active_checks,
            'pending_checks': pending_checks,
            'non_compliant_checks': ComplianceCheck.objects.filter(
                check_date__gte=timezone.now() - timedelta(days=30),
                status='non-compliant'
            ).count(),
            'compliant_checks': compliant_checks,
            'open_violations': open_violations,
            'overdue_violations': overdue_violations,
            'compliance_rate': round(compliance_rate, 1)
        }
    
    def _get_additional_dashboard_data(self):
        """Get additional dashboard data"""
        # Recent alerts
        recent_alerts = ComplianceAlert.objects.filter(
            is_acknowledged=False
        ).order_by('-alert_date')[:5]
        
        # Violation trends (last 6 months)
        violation_trends = []
        for i in range(6):
            month_start = timezone.now().replace(day=1) - timedelta(days=30*i)
            month_end = month_start + timedelta(days=30)
            count = ComplianceViolation.objects.filter(
                violation_date__gte=month_start,
                violation_date__lt=month_end
            ).count()
            violation_trends.append({
                'month': month_start.strftime('%Y-%m'),
                'count': count
            })
        
        # Framework compliance using calculator
        framework_compliance = compliance_calculator.calculate_framework_compliance_rates(90)
        
        return {
            'recent_alerts': ComplianceAlertSerializer(recent_alerts, many=True).data,
            'upcoming_deadlines': [],
            'violation_trends': violation_trends,
            'framework_compliance': framework_compliance,
            'compliance_trends': compliance_calculator.get_compliance_trends(6)
        }

    @action(detail=False, methods=['get'])
    def logs(self, request):
        """Get recent compliance logs"""
        try:
            # Get recent compliance checks with details
            recent_checks = ComplianceCheck.objects.select_related(
                'requirement', 'batch', 'vineyard'
            ).order_by('-check_date')[:20]
            
            logs = []
            for check in recent_checks:
                logs.append({
                    'id': check.id,
                    'timestamp': check.check_date,
                    'type': 'compliance_check',
                    'status': check.status,
                    'requirement': check.requirement.title,
                    'batch_id': check.batch.id if check.batch else None,
                    'vineyard': check.vineyard.name if check.vineyard else None,
                    'measured_value': check.measured_value,
                    'notes': check.notes,
                    'severity': check.requirement.severity
                })
            
            # Get recent violations with enhanced details
            recent_violations = ComplianceViolation.objects.select_related(
                'compliance_check__requirement', 'compliance_check__batch'
            ).order_by('-violation_date')[:10]
            
            for violation in recent_violations:
                check = violation.compliance_check
                logs.append({
                    'id': violation.id,
                    'timestamp': violation.violation_date,
                    'type': 'violation',
                    'status': violation.status,
                    'requirement': check.requirement.title,
                    'severity': violation.severity,
                    'description': violation.description,
                    'corrective_actions': violation.corrective_actions,
                    # Enhanced violation details
                    'actual_value': check.measured_value,
                    'parameter_failed': check.requirement.parameter_name if hasattr(check.requirement, 'parameter_name') else check.requirement.title,
                    'expected_range': f"{check.requirement.min_value} - {check.requirement.max_value}" if hasattr(check.requirement, 'min_value') else 'See requirement',
                    'batch_id': check.batch.id if check.batch else None,
                    'process_type': check.batch.current_status if check.batch else None,
                    'action_taken': violation.corrective_actions or 'Pending'
                })
            
            # Sort by timestamp
            logs.sort(key=lambda x: x['timestamp'], reverse=True)
            
            return Response(logs[:30])  # Return last 30 entries
            
        except Exception as e:
            logger.error(f"Error getting compliance logs: {str(e)}")
            return Response(
                {'error': 'Failed to get compliance logs'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['post'])
    def test_fermentation_compliance(self, request):
        """Test fermentation compliance with sample data"""
        try:
            from production.models import FermentationBatch, FermentationReading
            
            # Get batch ID from request
            batch_id = request.data.get('batch_id')
            if not batch_id:
                return Response({'error': 'batch_id required'}, status=400)
            
            batch = FermentationBatch.objects.get(id=batch_id)
            
            # Create test reading with violation-inducing values
            reading = FermentationReading.objects.create(
                batch=batch,
                temperature=request.data.get('temperature', 32.5),  # Outside range
                humidity=request.data.get('humidity', 85.0),  # Outside range
                sugar_content=request.data.get('sugar_content', 15.0),
                ph_level=request.data.get('ph_level', 4.2)  # Outside range
            )
            
            # Force create violations for testing
            violations_created = self._create_test_violations(batch, reading)
            
            # Test compliance using automated monitor
            compliance_monitor.monitor_batch_compliance(batch)
            
            return Response({
                'reading_id': reading.id,
                'batch_id': batch.id,
                'violations_created': violations_created,
                'temperature': reading.temperature,
                'humidity': reading.humidity,
                'ph_level': reading.ph_level,
                'message': f'Created {violations_created} violations for batch {batch.id}'
            })
            
        except Exception as e:
            logger.error(f"Error testing fermentation compliance: {str(e)}")
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def _create_test_violations(self, batch, reading):
        """Create test violations for demonstration"""
        violations_created = 0
        
        try:
            # Get or create requirements
            temp_req, _ = ComplianceRequirement.objects.get_or_create(
                requirement_code='FQS-TEMP-001',
                defaults={
                    'title': 'Temperature Control',
                    'description': 'Fermentation temperature must be within acceptable range',
                    'category': 'fermentation',
                    'severity': 'major',
                    'is_mandatory': True
                }
            )
            
            humidity_req, _ = ComplianceRequirement.objects.get_or_create(
                requirement_code='FQS-HUM-001',
                defaults={
                    'title': 'Humidity Control',
                    'description': 'Fermentation humidity must be within acceptable range',
                    'category': 'fermentation',
                    'severity': 'minor',
                    'is_mandatory': True
                }
            )
            
            ph_req, _ = ComplianceRequirement.objects.get_or_create(
                requirement_code='CCC-PH-001',
                defaults={
                    'title': 'pH Level Control',
                    'description': 'pH level must be within acceptable range',
                    'category': 'chemical',
                    'severity': 'major',
                    'is_mandatory': True
                }
            )
            
            # Create temperature violation if outside range
            temp_limits = batch.get_temperature_limits()
            if reading.temperature < temp_limits['min'] or reading.temperature > temp_limits['max']:
                temp_check = ComplianceCheck.objects.create(
                    requirement=temp_req,
                    batch=batch,
                    measured_value=reading.temperature,
                    status='failed',
                    notes=f'Temperature {reading.temperature}°C outside range {temp_limits["min"]}-{temp_limits["max"]}°C'
                )
                
                ComplianceViolation.objects.create(
                    compliance_check=temp_check,
                    severity='critical',
                    description=f'Temperature {reading.temperature}°C outside acceptable range {temp_limits["min"]}-{temp_limits["max"]}°C for {batch.get_wine_type_display()} wine',
                    root_cause='Temperature control system malfunction or improper settings',
                    corrective_actions='Adjusting cooling system and monitoring temperature closely',
                    target_resolution_date=timezone.now() + timedelta(hours=4)
                )
                violations_created += 1
            
            # Create humidity violation if outside range
            if reading.humidity < 60 or reading.humidity > 80:
                humidity_check = ComplianceCheck.objects.create(
                    requirement=humidity_req,
                    batch=batch,
                    measured_value=reading.humidity,
                    status='failed',
                    notes=f'Humidity {reading.humidity}% outside range 60-80%'
                )
                
                ComplianceViolation.objects.create(
                    compliance_check=humidity_check,
                    severity='medium',
                    description=f'Humidity {reading.humidity}% outside acceptable range 60-80%',
                    root_cause='Ventilation system needs adjustment',
                    corrective_actions='Monitoring humidity levels and adjusting ventilation',
                    target_resolution_date=timezone.now() + timedelta(hours=12)
                )
                violations_created += 1
            
            # Create pH violation if outside range
            if reading.ph_level:
                ph_limits = batch.get_ph_limits()
                if reading.ph_level < ph_limits['min'] or reading.ph_level > ph_limits['max']:
                    ph_check = ComplianceCheck.objects.create(
                        requirement=ph_req,
                        batch=batch,
                        measured_value=reading.ph_level,
                        status='failed',
                        notes=f'pH {reading.ph_level} outside range {ph_limits["min"]}-{ph_limits["max"]}'
                    )
                    
                    ComplianceViolation.objects.create(
                        compliance_check=ph_check,
                        severity='high',
                        description=f'pH {reading.ph_level} outside acceptable range {ph_limits["min"]}-{ph_limits["max"]} for {batch.get_wine_type_display()} wine',
                        root_cause='pH adjustment needed during fermentation process',
                        corrective_actions='Adding tartaric acid or potassium carbonate as needed',
                        target_resolution_date=timezone.now() + timedelta(hours=8)
                    )
                    violations_created += 1
            
            return violations_created
            
        except Exception as e:
            logger.error(f"Error creating test violations: {str(e)}")
            return 0
    
    @action(detail=False, methods=['get'])
    def batch_compliance_summary(self, request):
        """Get compliance summary for a specific batch"""
        try:
            batch_id = request.query_params.get('batch_id')
            if not batch_id:
                return Response({'error': 'batch_id required'}, status=400)
            
            # Get compliance checks for this batch
            checks = ComplianceCheck.objects.filter(batch_id=batch_id)
            violations = ComplianceViolation.objects.filter(compliance_check__batch_id=batch_id)
            
            summary = {
                'batch_id': batch_id,
                'total_checks': checks.count(),
                'passed_checks': checks.filter(status='passed').count(),
                'failed_checks': checks.filter(status='failed').count(),
                'pending_checks': checks.filter(status='pending').count(),
                'total_violations': violations.count(),
                'open_violations': violations.filter(status__in=['open', 'investigating', 'corrective_action']).count(),
                'resolved_violations': violations.filter(status='closed').count(),
                'compliance_rate': (checks.filter(status='passed').count() / checks.count() * 100) if checks.count() > 0 else 0,
                'last_check': checks.order_by('-check_date').first(),
                'critical_violations': violations.filter(severity='critical').count(),
                'recent_checks': checks.order_by('-check_date')[:5],
                'active_violations': violations.filter(status__in=['open', 'investigating', 'corrective_action']).order_by('-violation_date')[:5]
            }
            
            return Response(summary)
            
        except Exception as e:
            logger.error(f"Error getting batch compliance summary: {str(e)}")
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get'])
    def live_fermentation_data(self, request):
        """Get live fermentation data for compliance monitoring"""
        try:
            from production.models import FermentationReading
            
            # Get recent readings from last 24 hours
            recent_readings = FermentationReading.objects.filter(
                timestamp__gte=timezone.now() - timedelta(hours=24)
            ).select_related('batch').order_by('-timestamp')[:50]
            
            readings_data = []
            for reading in recent_readings:
                readings_data.append({
                    'id': reading.id,
                    'batch_id': reading.batch.id,
                    'temperature': reading.temperature,
                    'humidity': reading.humidity,
                    'sugar_content': reading.sugar_content,
                    'timestamp': reading.timestamp,
                    'anomaly_detected': reading.anomaly_detected,
                    'batch_status': reading.batch.current_status,
                    'batch_start_date': reading.batch.start_date
                })
            
            return Response(readings_data)
            
        except Exception as e:
            logger.error(f"Error getting live fermentation data: {str(e)}")
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get'])
    def compliance_rates(self, request):
        """Get detailed compliance rates and metrics"""
        try:
            period_days = int(request.query_params.get('period_days', 30))
            
            rates_data = {
                'overall_rate': compliance_calculator.calculate_overall_compliance_rate(period_days),
                'framework_rates': compliance_calculator.calculate_framework_compliance_rates(period_days),
                'category_rates': compliance_calculator.calculate_category_compliance_rates(period_days),
                'violation_impact_score': compliance_calculator.calculate_violation_impact_score(period_days),
                'trends': compliance_calculator.get_compliance_trends(6),
                'period_days': period_days,
                'last_updated': timezone.now().isoformat()
            }
            
            # Add vineyard-specific rates if requested
            vineyard_id = request.query_params.get('vineyard_id')
            if vineyard_id:
                rates_data['vineyard_rate'] = compliance_calculator.calculate_vineyard_compliance_rate(vineyard_id, period_days)
            
            # Add batch-specific rates if requested
            batch_id = request.query_params.get('batch_id')
            if batch_id:
                rates_data['batch_rate'] = compliance_calculator.calculate_batch_compliance_rate(batch_id)
            
            return Response(rates_data)
            
        except Exception as e:
            logger.error(f"Error getting compliance rates: {str(e)}")
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get'])
    def compliance_rules(self, request):
        """Get compliance rules and limits"""
        try:
            rules = {
                'temperature_limits': {
                    'primary_fermentation': {'min': 18.0, 'max': 28.0, 'optimal_min': 20.0, 'optimal_max': 26.0},
                    'malolactic_fermentation': {'min': 16.0, 'max': 22.0, 'optimal_min': 18.0, 'optimal_max': 20.0},
                    'aging': {'min': 12.0, 'max': 18.0, 'optimal_min': 14.0, 'optimal_max': 16.0}
                },
                'humidity_limits': {
                    'primary_fermentation': {'min': 60.0, 'max': 80.0, 'optimal_min': 65.0, 'optimal_max': 75.0},
                    'malolactic_fermentation': {'min': 65.0, 'max': 85.0, 'optimal_min': 70.0, 'optimal_max': 80.0},
                    'aging': {'min': 50.0, 'max': 70.0, 'optimal_min': 55.0, 'optimal_max': 65.0}
                },
                'alcohol_limits': {
                    'table_wine': {'min': 8.5, 'max': 15.0},
                    'fortified_wine': {'min': 15.0, 'max': 22.0}
                },
                'sulfite_limits': {
                    'red_wine': {'max': 160},  # mg/L
                    'white_wine': {'max': 210},  # mg/L
                    'declaration_threshold': 10  # mg/L
                },
                'ph_limits': {
                    'must': {'min': 3.0, 'max': 4.0},
                    'fermentation': {'min': 3.2, 'max': 3.8},
                    'final': {'min': 3.1, 'max': 3.6}
                },
                'sugar_content_rules': {
                    'initial_brix_min': 18.0,
                    'initial_brix_max': 28.0,
                    'fermentation_rate_min': 0.5,
                    'stuck_fermentation_threshold': 0.1,
                    'completion_threshold': 2.0
                }
            }
            
            return Response(rules)
            
        except Exception as e:
            logger.error(f"Error getting compliance rules: {str(e)}")
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )