from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import date, timedelta
from compliance.models import (
    RegulatoryFramework, ComplianceRequirement, ComplianceAlert
)

class Command(BaseCommand):
    help = 'Seed compliance data with regulatory frameworks and requirements'

    def handle(self, *args, **options):
        self.stdout.write('Seeding compliance data...')
        
        # Create Regulatory Frameworks
        frameworks = [
            {
                'name': 'Hazard Analysis Critical Control Points',
                'code': 'HACCP',
                'description': 'International food safety management system for wine production',
                'country': 'International',
                'authority': 'Codex Alimentarius Commission',
                'website': 'https://www.fao.org/fao-who-codexalimentarius'
            },
            {
                'name': 'Fermentation Quality Standards',
                'code': 'FQS',
                'description': 'Temperature, humidity, and sugar content monitoring standards',
                'country': 'Local',
                'authority': 'Wine Industry Standards Board',
                'website': ''
            },
            {
                'name': 'Production Traceability',
                'code': 'PT',
                'description': 'Complete batch tracking from vineyard to final product',
                'country': 'Local',
                'authority': 'Production Quality Authority',
                'website': ''
            },
            {
                'name': 'Chemical Composition Control',
                'code': 'CCC',
                'description': 'Alcohol content, pH levels, and sulfite monitoring standards',
                'country': 'Local',
                'authority': 'Chemical Safety Board',
                'website': ''
            }
        ]
        
        created_frameworks = {}
        for fw_data in frameworks:
            framework, created = RegulatoryFramework.objects.get_or_create(
                code=fw_data['code'],
                defaults=fw_data
            )
            created_frameworks[fw_data['code']] = framework
            if created:
                self.stdout.write(f'Created framework: {framework.name}')
            else:
                self.stdout.write(f'Framework exists: {framework.name}')
        
        # Create Compliance Requirements
        requirements = [
            # HACCP Requirements
            {
                'framework': 'HACCP',
                'title': 'Critical Control Point Monitoring',
                'description': 'Monitor critical control points in wine production process',
                'category': 'safety',
                'severity': 'critical',
                'requirement_code': 'HACCP-CCP-001',
                'inspection_frequency_days': 1,
                'is_mandatory': True
            },
            {
                'framework': 'HACCP',
                'title': 'Hazard Analysis Documentation',
                'description': 'Document hazard analysis for wine production process',
                'category': 'documentation',
                'severity': 'high',
                'requirement_code': 'HACCP-HAZ-001',
                'inspection_frequency_days': 180,
                'is_mandatory': True
            },
            {
                'framework': 'HACCP',
                'title': 'Corrective Action Procedures',
                'description': 'Implement corrective action procedures for deviations',
                'category': 'safety',
                'severity': 'high',
                'requirement_code': 'HACCP-CAP-001',
                'inspection_frequency_days': 30,
                'is_mandatory': True
            },
            
            # Fermentation Quality Standards
            {
                'framework': 'FQS',
                'title': 'Temperature Control During Fermentation',
                'description': 'Maintain temperature between 18-28°C for red wines, 12-18°C for white wines',
                'category': 'production',
                'severity': 'high',
                'requirement_code': 'FQS-TEMP-001',
                'min_value': 12.0,
                'max_value': 28.0,
                'inspection_frequency_days': 1,
                'is_mandatory': True
            },
            {
                'framework': 'FQS',
                'title': 'White Wine Temperature Control',
                'description': 'Lower fermentation temperatures (12-18°C) preferred for white wines',
                'category': 'production',
                'severity': 'high',
                'requirement_code': 'FQS-TEMP-002',
                'min_value': 12.0,
                'max_value': 18.0,
                'inspection_frequency_days': 1,
                'is_mandatory': True
            },
            {
                'framework': 'FQS',
                'title': 'Humidity Control',
                'description': 'Maintain humidity between 60-80% during fermentation',
                'category': 'production',
                'severity': 'medium',
                'requirement_code': 'FQS-HUM-001',
                'min_value': 60.0,
                'max_value': 80.0,
                'inspection_frequency_days': 1,
                'is_mandatory': True
            },
            {
                'framework': 'FQS',
                'title': 'Sugar Content Progression Monitoring',
                'description': 'Monitor sugar content progression curve - should trend downward during fermentation',
                'category': 'quality',
                'severity': 'medium',
                'requirement_code': 'FQS-SUG-001',
                'inspection_frequency_days': 2,
                'is_mandatory': True
            },
            
            # Production Traceability
            {
                'framework': 'PT',
                'title': 'Batch Identification',
                'description': 'Maintain unique identification for each production batch',
                'category': 'documentation',
                'severity': 'high',
                'requirement_code': 'PT-BAT-001',
                'inspection_frequency_days': 1,
                'is_mandatory': True
            },
            {
                'framework': 'PT',
                'title': 'Vineyard Source Tracking',
                'description': 'Track grape source from vineyard to batch',
                'category': 'documentation',
                'severity': 'medium',
                'requirement_code': 'PT-VIN-001',
                'inspection_frequency_days': 30,
                'is_mandatory': True
            },
            {
                'framework': 'PT',
                'title': 'Production Records',
                'description': 'Maintain detailed production records for each batch',
                'category': 'documentation',
                'severity': 'high',
                'requirement_code': 'PT-REC-001',
                'inspection_frequency_days': 7,
                'is_mandatory': True
            },
            
            # Chemical Composition Control
            {
                'framework': 'CCC',
                'title': 'Alcohol Content Verification',
                'description': 'Verify alcohol content meets quality standards (8.5-15%)',
                'category': 'quality',
                'severity': 'high',
                'requirement_code': 'CCC-ALC-001',
                'min_value': 8.5,
                'max_value': 15.0,
                'inspection_frequency_days': 30,
                'is_mandatory': True
            },
            {
                'framework': 'CCC',
                'title': 'pH Level Control',
                'description': 'Maintain pH levels between 3.1-3.8',
                'category': 'quality',
                'severity': 'medium',
                'requirement_code': 'CCC-PH-001',
                'min_value': 3.1,
                'max_value': 3.8,
                'inspection_frequency_days': 7,
                'is_mandatory': True
            },
            {
                'framework': 'CCC',
                'title': 'Sulfite Content Limits',
                'description': 'Ensure sulfite content within safe limits (max 160 mg/L)',
                'category': 'quality',
                'severity': 'high',
                'requirement_code': 'CCC-SUL-001',
                'min_value': 0,
                'max_value': 160,
                'inspection_frequency_days': 30,
                'is_mandatory': True
            }
        ]
        
        for req_data in requirements:
            framework_code = req_data.pop('framework')
            framework = created_frameworks[framework_code]
            
            requirement, created = ComplianceRequirement.objects.get_or_create(
                framework=framework,
                requirement_code=req_data['requirement_code'],
                defaults={
                    **req_data,
                    'effective_date': date.today()
                }
            )
            
            if created:
                self.stdout.write(f'Created requirement: {requirement.title}')
            else:
                self.stdout.write(f'Requirement exists: {requirement.title}')
        
        # Create some sample alerts
        alerts = [
            {
                'alert_type': 'check_due',
                'priority': 'high',
                'title': 'Temperature Check Due',
                'message': 'Daily temperature compliance check is due for active fermentation batches',
                'alert_date': timezone.now(),
                'due_date': timezone.now() + timedelta(hours=2)
            },
            {
                'alert_type': 'document_expiry',
                'priority': 'medium',
                'title': 'Production Records Review',
                'message': 'Monthly production records review is approaching deadline',
                'alert_date': timezone.now(),
                'due_date': timezone.now() + timedelta(days=7)
            }
        ]
        
        for alert_data in alerts:
            alert, created = ComplianceAlert.objects.get_or_create(
                title=alert_data['title'],
                defaults=alert_data
            )
            
            if created:
                self.stdout.write(f'Created alert: {alert.title}')
            else:
                self.stdout.write(f'Alert exists: {alert.title}')
        
        self.stdout.write(
            self.style.SUCCESS('Successfully seeded compliance data!')
        )