from django.db import models
from django.conf import settings

class ReportTemplate(models.Model):
    REPORT_TYPES = [
        ('PR', 'Production'),
        ('IN', 'Inventory'),
        ('SA', 'Sales'),
        ('FI', 'Financial'),
        ('SC', 'Supply Chain'),
        ('QC', 'Quality Control'),
    ]
    
    name = models.CharField(max_length=100)
    report_type = models.CharField(max_length=2, choices=REPORT_TYPES)
    template_file = models.FileField(upload_to='report_templates/')
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

class GeneratedReport(models.Model):
    template = models.ForeignKey(ReportTemplate, on_delete=models.CASCADE)
    generated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    generation_date = models.DateTimeField(auto_now_add=True)
    period_start = models.DateField()
    period_end = models.DateField()
    report_file = models.FileField(upload_to='generated_reports/')
    parameters = models.JSONField(default=dict)  # Custom parameters used
    is_scheduled = models.BooleanField(default=False)

class DashboardConfig(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    config = models.JSONField()  # Saved dashboard configuration
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    last_modified = models.DateTimeField(auto_now=True)

class KPI(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    calculation_logic = models.TextField()  # Could be a formula or function reference
    category = models.CharField(max_length=50)  # Production, Sales, etc.
    is_active = models.BooleanField(default=True)