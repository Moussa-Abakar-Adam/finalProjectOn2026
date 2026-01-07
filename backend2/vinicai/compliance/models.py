from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
from datetime import timedelta


class RegulatoryFramework(models.Model):
    """Different regulatory frameworks (FDA, EU, TTB, etc.)"""
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=20, unique=True)
    description = models.TextField()
    country = models.CharField(max_length=100)
    authority = models.CharField(max_length=200)
    website = models.URLField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.name} ({self.code})"


class ComplianceRequirement(models.Model):
    """Specific compliance requirements under each framework"""
    CATEGORY_CHOICES = [
        ('production', 'Production'),
        ('quality', 'Quality Control'),
        ('labeling', 'Labeling'),
        ('storage', 'Storage'),
        ('distribution', 'Distribution'),
        ('environmental', 'Environmental'),
        ('safety', 'Safety'),
        ('documentation', 'Documentation'),
    ]
    
    SEVERITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('critical', 'Critical'),
    ]
    
    framework = models.ForeignKey(RegulatoryFramework, on_delete=models.CASCADE)
    title = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    severity = models.CharField(max_length=10, choices=SEVERITY_CHOICES)
    requirement_code = models.CharField(max_length=50)
    
    # Compliance parameters
    min_value = models.FloatField(null=True, blank=True)
    max_value = models.FloatField(null=True, blank=True)
    required_documentation = models.JSONField(default=list)
    inspection_frequency_days = models.IntegerField(default=30)
    
    is_mandatory = models.BooleanField(default=True)
    effective_date = models.DateField()
    expiry_date = models.DateField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['framework', 'requirement_code']
    
    def __str__(self):
        return f"{self.framework.code} - {self.title}"


class ComplianceCheck(models.Model):
    """Individual compliance checks performed"""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('in_progress', 'In Progress'),
        ('passed', 'Passed'),
        ('failed', 'Failed'),
        ('requires_action', 'Requires Action'),
    ]
    
    requirement = models.ForeignKey(ComplianceRequirement, on_delete=models.CASCADE)
    check_date = models.DateTimeField(default=timezone.now)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # Check results
    measured_value = models.FloatField(null=True, blank=True)
    notes = models.TextField(blank=True)
    evidence_files = models.JSONField(default=list)
    
    # Related objects
    vineyard = models.ForeignKey('production.Vineyard', on_delete=models.CASCADE, null=True, blank=True)
    harvest = models.ForeignKey('production.Harvest', on_delete=models.CASCADE, null=True, blank=True)
    batch = models.ForeignKey('production.FermentationBatch', on_delete=models.CASCADE, null=True, blank=True, related_name='compliance_checks')
    
    # Personnel
    checked_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='compliance_checks_performed')
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='verified_compliance_checks'
    )
    
    # Follow-up
    next_check_date = models.DateTimeField(null=True, blank=True)
    corrective_actions = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def save(self, *args, **kwargs):
        # Auto-calculate next check date
        if not self.next_check_date and self.requirement.inspection_frequency_days:
            self.next_check_date = self.check_date + timedelta(days=self.requirement.inspection_frequency_days)
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.requirement.title} - {self.check_date.date()}"


class ComplianceViolation(models.Model):
    """Compliance violations and non-conformances"""
    SEVERITY_CHOICES = [
        ('minor', 'Minor'),
        ('major', 'Major'),
        ('critical', 'Critical'),
    ]
    
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('investigating', 'Investigating'),
        ('corrective_action', 'Corrective Action'),
        ('closed', 'Closed'),
    ]
    
    compliance_check = models.ForeignKey(ComplianceCheck, on_delete=models.CASCADE)
    violation_date = models.DateTimeField(default=timezone.now)
    severity = models.CharField(max_length=10, choices=SEVERITY_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    
    description = models.TextField()
    root_cause = models.TextField(blank=True)
    corrective_actions = models.TextField(blank=True)
    preventive_actions = models.TextField(blank=True)
    
    # Timeline
    target_resolution_date = models.DateTimeField()
    actual_resolution_date = models.DateTimeField(null=True, blank=True)
    
    # Personnel
    reported_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True,
        related_name='assigned_violations'
    )
    
    # Financial impact
    estimated_cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    actual_cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Violation: {self.compliance_check.requirement.title} - {self.severity}"


class AuditTrail(models.Model):
    """Audit trail for compliance activities"""
    ACTION_CHOICES = [
        ('create', 'Create'),
        ('update', 'Update'),
        ('delete', 'Delete'),
        ('check', 'Compliance Check'),
        ('violation', 'Violation Reported'),
        ('resolution', 'Violation Resolved'),
    ]
    
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    timestamp = models.DateTimeField(auto_now_add=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    
    # Object references
    object_type = models.CharField(max_length=50)
    object_id = models.PositiveIntegerField()
    
    # Change details
    old_values = models.JSONField(default=dict, blank=True)
    new_values = models.JSONField(default=dict, blank=True)
    notes = models.TextField(blank=True)
    
    # IP and session info
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    
    def __str__(self):
        return f"{self.action} - {self.object_type} #{self.object_id} by {self.user}"


class ComplianceDocument(models.Model):
    """Documents related to compliance"""
    DOCUMENT_TYPES = [
        ('certificate', 'Certificate'),
        ('permit', 'Permit'),
        ('license', 'License'),
        ('inspection_report', 'Inspection Report'),
        ('test_result', 'Test Result'),
        ('sop', 'Standard Operating Procedure'),
        ('policy', 'Policy'),
        ('training_record', 'Training Record'),
    ]
    
    title = models.CharField(max_length=200)
    document_type = models.CharField(max_length=20, choices=DOCUMENT_TYPES)
    document_number = models.CharField(max_length=100, unique=True)
    
    # File storage
    file_path = models.FileField(upload_to='compliance_documents/')
    file_hash = models.CharField(max_length=64)  # SHA-256 hash for integrity
    
    # Metadata
    version = models.CharField(max_length=20, default='1.0')
    effective_date = models.DateField()
    expiry_date = models.DateField(null=True, blank=True)
    
    # Relationships
    requirements = models.ManyToManyField(ComplianceRequirement, blank=True)
    compliance_checks = models.ManyToManyField(ComplianceCheck, blank=True)
    
    # Personnel
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True,
        related_name='approved_documents'
    )
    
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.document_number} - {self.title}"


class ComplianceAlert(models.Model):
    """Alerts for upcoming compliance deadlines"""
    ALERT_TYPES = [
        ('check_due', 'Compliance Check Due'),
        ('document_expiry', 'Document Expiring'),
        ('violation_overdue', 'Violation Resolution Overdue'),
        ('inspection_scheduled', 'Inspection Scheduled'),
    ]
    
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]
    
    alert_type = models.CharField(max_length=20, choices=ALERT_TYPES)
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES)
    title = models.CharField(max_length=200)
    message = models.TextField()
    
    # Related objects
    compliance_check = models.ForeignKey(ComplianceCheck, on_delete=models.CASCADE, null=True, blank=True)
    violation = models.ForeignKey(ComplianceViolation, on_delete=models.CASCADE, null=True, blank=True)
    document = models.ForeignKey(ComplianceDocument, on_delete=models.CASCADE, null=True, blank=True)
    
    # Alert timing
    alert_date = models.DateTimeField()
    due_date = models.DateTimeField()
    
    # Status
    is_acknowledged = models.BooleanField(default=False)
    acknowledged_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True
    )
    acknowledged_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.title} - {self.priority}"


class ComplianceMetric(models.Model):
    """Compliance performance metrics"""
    METRIC_TYPES = [
        ('compliance_rate', 'Compliance Rate'),
        ('violation_count', 'Violation Count'),
        ('resolution_time', 'Average Resolution Time'),
        ('cost_impact', 'Cost Impact'),
        ('audit_score', 'Audit Score'),
    ]
    
    metric_type = models.CharField(max_length=20, choices=METRIC_TYPES)
    period_start = models.DateField()
    period_end = models.DateField()
    
    # Metric values
    value = models.FloatField()
    target_value = models.FloatField(null=True, blank=True)
    unit = models.CharField(max_length=20, blank=True)
    
    # Context
    framework = models.ForeignKey(RegulatoryFramework, on_delete=models.CASCADE, null=True, blank=True)
    category = models.CharField(max_length=20, blank=True)
    
    # Metadata
    calculated_at = models.DateTimeField(auto_now_add=True)
    calculated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    
    def __str__(self):
        return f"{self.metric_type} - {self.period_start} to {self.period_end}: {self.value}"