from django.contrib import admin
from .models import (
    RegulatoryFramework, ComplianceRequirement, ComplianceCheck,
    ComplianceViolation, AuditTrail, ComplianceDocument,
    ComplianceAlert, ComplianceMetric
)


@admin.register(RegulatoryFramework)
class RegulatoryFrameworkAdmin(admin.ModelAdmin):
    list_display = ['name', 'code', 'country', 'authority', 'is_active', 'created_at']
    list_filter = ['country', 'is_active', 'created_at']
    search_fields = ['name', 'code', 'authority']
    ordering = ['name']


@admin.register(ComplianceRequirement)
class ComplianceRequirementAdmin(admin.ModelAdmin):
    list_display = ['title', 'framework', 'category', 'severity', 'is_mandatory', 'effective_date']
    list_filter = ['framework', 'category', 'severity', 'is_mandatory', 'effective_date']
    search_fields = ['title', 'requirement_code', 'description']
    ordering = ['-effective_date']
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('framework', 'title', 'description', 'requirement_code')
        }),
        ('Classification', {
            'fields': ('category', 'severity', 'is_mandatory')
        }),
        ('Parameters', {
            'fields': ('min_value', 'max_value', 'required_documentation', 'inspection_frequency_days')
        }),
        ('Dates', {
            'fields': ('effective_date', 'expiry_date')
        })
    )


@admin.register(ComplianceCheck)
class ComplianceCheckAdmin(admin.ModelAdmin):
    list_display = ['requirement', 'status', 'check_date', 'measured_value', 'checked_by', 'verified_by']
    list_filter = ['status', 'check_date', 'requirement__category', 'requirement__severity']
    search_fields = ['requirement__title', 'notes', 'checked_by__username']
    ordering = ['-check_date']
    
    fieldsets = (
        ('Check Information', {
            'fields': ('requirement', 'check_date', 'status')
        }),
        ('Measurements', {
            'fields': ('measured_value', 'notes', 'evidence_files')
        }),
        ('Related Objects', {
            'fields': ('vineyard', 'harvest', 'batch')
        }),
        ('Personnel', {
            'fields': ('checked_by', 'verified_by')
        }),
        ('Follow-up', {
            'fields': ('next_check_date', 'corrective_actions')
        })
    )
    
    readonly_fields = ['checked_by']
    
    def save_model(self, request, obj, form, change):
        if not change:  # New object
            obj.checked_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(ComplianceViolation)
class ComplianceViolationAdmin(admin.ModelAdmin):
    list_display = ['compliance_check', 'severity', 'status', 'violation_date', 'target_resolution_date', 'assigned_to']
    list_filter = ['severity', 'status', 'violation_date', 'target_resolution_date']
    search_fields = ['description', 'root_cause', 'corrective_actions']
    ordering = ['-violation_date']
    
    fieldsets = (
        ('Violation Details', {
            'fields': ('compliance_check', 'violation_date', 'severity', 'status')
        }),
        ('Description', {
            'fields': ('description', 'root_cause')
        }),
        ('Actions', {
            'fields': ('corrective_actions', 'preventive_actions')
        }),
        ('Timeline', {
            'fields': ('target_resolution_date', 'actual_resolution_date')
        }),
        ('Personnel', {
            'fields': ('reported_by', 'assigned_to')
        }),
        ('Financial Impact', {
            'fields': ('estimated_cost', 'actual_cost')
        })
    )
    
    readonly_fields = ['reported_by']
    
    def save_model(self, request, obj, form, change):
        if not change:  # New object
            obj.reported_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(AuditTrail)
class AuditTrailAdmin(admin.ModelAdmin):
    list_display = ['action', 'object_type', 'object_id', 'user', 'timestamp']
    list_filter = ['action', 'object_type', 'timestamp']
    search_fields = ['object_type', 'notes', 'user__username']
    ordering = ['-timestamp']
    readonly_fields = ['timestamp', 'user', 'ip_address', 'user_agent']
    
    def has_add_permission(self, request):
        return False  # Audit trails should only be created automatically
    
    def has_change_permission(self, request, obj=None):
        return False  # Audit trails should be immutable
    
    def has_delete_permission(self, request, obj=None):
        return False  # Audit trails should be permanent


@admin.register(ComplianceDocument)
class ComplianceDocumentAdmin(admin.ModelAdmin):
    list_display = ['title', 'document_type', 'document_number', 'effective_date', 'expiry_date', 'is_active']
    list_filter = ['document_type', 'is_active', 'effective_date', 'expiry_date']
    search_fields = ['title', 'document_number']
    ordering = ['-created_at']
    
    fieldsets = (
        ('Document Information', {
            'fields': ('title', 'document_type', 'document_number', 'version')
        }),
        ('File', {
            'fields': ('file_path', 'file_hash')
        }),
        ('Dates', {
            'fields': ('effective_date', 'expiry_date')
        }),
        ('Relationships', {
            'fields': ('requirements', 'compliance_checks')
        }),
        ('Personnel', {
            'fields': ('created_by', 'approved_by')
        }),
        ('Status', {
            'fields': ('is_active',)
        })
    )
    
    readonly_fields = ['created_by', 'file_hash']
    filter_horizontal = ['requirements', 'compliance_checks']
    
    def save_model(self, request, obj, form, change):
        if not change:  # New object
            obj.created_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(ComplianceAlert)
class ComplianceAlertAdmin(admin.ModelAdmin):
    list_display = ['title', 'alert_type', 'priority', 'alert_date', 'due_date', 'is_acknowledged']
    list_filter = ['alert_type', 'priority', 'is_acknowledged', 'alert_date']
    search_fields = ['title', 'message']
    ordering = ['-alert_date']
    
    fieldsets = (
        ('Alert Information', {
            'fields': ('alert_type', 'priority', 'title', 'message')
        }),
        ('Related Objects', {
            'fields': ('compliance_check', 'violation', 'document')
        }),
        ('Timing', {
            'fields': ('alert_date', 'due_date')
        }),
        ('Acknowledgment', {
            'fields': ('is_acknowledged', 'acknowledged_by', 'acknowledged_at')
        })
    )
    
    readonly_fields = ['acknowledged_at']


@admin.register(ComplianceMetric)
class ComplianceMetricAdmin(admin.ModelAdmin):
    list_display = ['metric_type', 'period_start', 'period_end', 'value', 'target_value', 'unit']
    list_filter = ['metric_type', 'framework', 'period_start']
    search_fields = ['metric_type', 'category']
    ordering = ['-period_end']
    
    fieldsets = (
        ('Metric Information', {
            'fields': ('metric_type', 'period_start', 'period_end')
        }),
        ('Values', {
            'fields': ('value', 'target_value', 'unit')
        }),
        ('Context', {
            'fields': ('framework', 'category')
        }),
        ('Metadata', {
            'fields': ('calculated_by', 'calculated_at')
        })
    )
    
    readonly_fields = ['calculated_at', 'calculated_by']
    
    def save_model(self, request, obj, form, change):
        if not change:  # New object
            obj.calculated_by = request.user
        super().save_model(request, obj, form, change)