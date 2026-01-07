from rest_framework import serializers
from .models import (
    RegulatoryFramework, ComplianceRequirement, ComplianceCheck,
    ComplianceViolation, AuditTrail, ComplianceDocument,
    ComplianceAlert, ComplianceMetric
)


class RegulatoryFrameworkSerializer(serializers.ModelSerializer):
    class Meta:
        model = RegulatoryFramework
        fields = '__all__'


class ComplianceRequirementSerializer(serializers.ModelSerializer):
    framework_name = serializers.CharField(source='framework.name', read_only=True)
    framework_code = serializers.CharField(source='framework.code', read_only=True)
    
    class Meta:
        model = ComplianceRequirement
        fields = '__all__'


class ComplianceCheckSerializer(serializers.ModelSerializer):
    requirement_title = serializers.CharField(source='requirement.title', read_only=True)
    requirement_category = serializers.CharField(source='requirement.category', read_only=True)
    framework_name = serializers.CharField(source='requirement.framework.name', read_only=True)
    checked_by_name = serializers.CharField(source='checked_by.username', read_only=True)
    verified_by_name = serializers.CharField(source='verified_by.username', read_only=True)
    
    # Related object names
    vineyard_name = serializers.CharField(source='vineyard.name', read_only=True)
    harvest_date = serializers.DateField(source='harvest.harvest_date', read_only=True)
    batch_id = serializers.IntegerField(source='batch.id', read_only=True)
    
    class Meta:
        model = ComplianceCheck
        fields = '__all__'


class ComplianceViolationSerializer(serializers.ModelSerializer):
    requirement_title = serializers.CharField(source='compliance_check.requirement.title', read_only=True)
    framework_name = serializers.CharField(source='compliance_check.requirement.framework.name', read_only=True)
    reported_by_name = serializers.CharField(source='reported_by.username', read_only=True)
    assigned_to_name = serializers.CharField(source='assigned_to.username', read_only=True)
    
    days_overdue = serializers.SerializerMethodField()
    
    class Meta:
        model = ComplianceViolation
        fields = '__all__'
    
    def get_days_overdue(self, obj):
        from django.utils import timezone
        if obj.target_resolution_date and not obj.actual_resolution_date:
            delta = timezone.now() - obj.target_resolution_date
            return max(0, delta.days)
        return 0


class AuditTrailSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = AuditTrail
        fields = '__all__'


class ComplianceDocumentSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)
    approved_by_name = serializers.CharField(source='approved_by.username', read_only=True)
    days_until_expiry = serializers.SerializerMethodField()
    
    class Meta:
        model = ComplianceDocument
        fields = '__all__'
    
    def get_days_until_expiry(self, obj):
        from django.utils import timezone
        if obj.expiry_date:
            delta = obj.expiry_date - timezone.now().date()
            return delta.days
        return None


class ComplianceAlertSerializer(serializers.ModelSerializer):
    acknowledged_by_name = serializers.CharField(source='acknowledged_by.username', read_only=True)
    days_until_due = serializers.SerializerMethodField()
    
    class Meta:
        model = ComplianceAlert
        fields = '__all__'
    
    def get_days_until_due(self, obj):
        from django.utils import timezone
        delta = obj.due_date - timezone.now()
        return delta.days


class ComplianceMetricSerializer(serializers.ModelSerializer):
    framework_name = serializers.CharField(source='framework.name', read_only=True)
    calculated_by_name = serializers.CharField(source='calculated_by.username', read_only=True)
    performance_status = serializers.SerializerMethodField()
    
    class Meta:
        model = ComplianceMetric
        fields = '__all__'
    
    def get_performance_status(self, obj):
        if obj.target_value:
            if obj.value >= obj.target_value:
                return 'meeting_target'
            elif obj.value >= obj.target_value * 0.8:
                return 'approaching_target'
            else:
                return 'below_target'
        return 'no_target_set'


class ComplianceDashboardSerializer(serializers.Serializer):
    """Serializer for compliance dashboard data"""
    total_requirements = serializers.IntegerField()
    active_checks = serializers.IntegerField()
    pending_checks = serializers.IntegerField()
    failed_checks = serializers.IntegerField()
    open_violations = serializers.IntegerField()
    overdue_violations = serializers.IntegerField()
    compliance_rate = serializers.FloatField()
    recent_alerts = ComplianceAlertSerializer(many=True)
    upcoming_deadlines = serializers.ListField()
    violation_trends = serializers.ListField()
    framework_compliance = serializers.ListField()