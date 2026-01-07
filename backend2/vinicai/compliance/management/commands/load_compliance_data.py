from django.core.management.base import BaseCommand
from compliance.models import RegulatoryFramework, ComplianceRequirement
from django.utils import timezone
from datetime import date


class Command(BaseCommand):
    help = 'Load initial compliance data (frameworks and requirements)'
    
    def handle(self, *args, **options):
        self.stdout.write('Loading compliance data...')
        
        # Create regulatory frameworks
        frameworks_data = [
            {
                'name': 'Food and Drug Administration',
                'code': 'FDA',
                'description': 'US FDA regulations for food and beverage production',
                'country': 'United States',
                'authority': 'U.S. Food and Drug Administration',
                'website': 'https://www.fda.gov'
            },
            {
                'name': 'European Union Wine Regulations',
                'code': 'EU-WINE',
                'description': 'European Union regulations for wine production and labeling',
                'country': 'European Union',
                'authority': 'European Commission',
                'website': 'https://ec.europa.eu'
            },
            {
                'name': 'Alcohol and Tobacco Tax and Trade Bureau',
                'code': 'TTB',
                'description': 'US TTB regulations for alcoholic beverage production',
                'country': 'United States',
                'authority': 'Alcohol and Tobacco Tax and Trade Bureau',
                'website': 'https://www.ttb.gov'
            },
            {
                'name': 'HACCP Food Safety',
                'code': 'HACCP',
                'description': 'Hazard Analysis Critical Control Points food safety system',
                'country': 'International',
                'authority': 'Codex Alimentarius Commission',
                'website': 'https://www.fao.org/fao-who-codexalimentarius'
            }
        ]
        
        frameworks_created = 0
        for framework_data in frameworks_data:
            framework, created = RegulatoryFramework.objects.get_or_create(
                code=framework_data['code'],
                defaults=framework_data
            )
            if created:
                frameworks_created += 1
                self.stdout.write(f'Created framework: {framework.name}')
        
        # Create compliance requirements
        requirements_data = [
            # FDA Requirements
            {
                'framework_code': 'FDA',
                'title': 'Temperature Control During Fermentation',
                'description': 'Maintain proper temperature control during fermentation process',
                'category': 'production',
                'severity': 'high',
                'requirement_code': 'FDA-TEMP-001',
                'min_value': 15.0,
                'max_value': 30.0,
                'inspection_frequency_days': 7
            },
            {
                'framework_code': 'FDA',
                'title': 'Sanitation Records',
                'description': 'Maintain detailed sanitation and cleaning records',
                'category': 'documentation',
                'severity': 'high',
                'requirement_code': 'FDA-SAN-001',
                'required_documentation': ['cleaning_logs', 'sanitation_procedures'],
                'inspection_frequency_days': 30
            },
            # TTB Requirements
            {
                'framework_code': 'TTB',
                'title': 'Production Records',
                'description': 'Maintain accurate production records and batch documentation',
                'category': 'documentation',
                'severity': 'critical',
                'requirement_code': 'TTB-PROD-001',
                'required_documentation': ['batch_records', 'production_logs'],
                'inspection_frequency_days': 30
            },
            {
                'framework_code': 'TTB',
                'title': 'Alcohol Content Verification',
                'description': 'Verify and document alcohol content of finished products',
                'category': 'quality',
                'severity': 'critical',
                'requirement_code': 'TTB-ALC-001',
                'min_value': 7.0,
                'max_value': 16.0,
                'inspection_frequency_days': 14
            },
            # EU Requirements
            {
                'framework_code': 'EU-WINE',
                'title': 'Sulfite Content Limits',
                'description': 'Ensure sulfite content is within EU regulatory limits',
                'category': 'quality',
                'severity': 'high',
                'requirement_code': 'EU-SUL-001',
                'max_value': 150.0,
                'inspection_frequency_days': 30
            },
            {
                'framework_code': 'EU-WINE',
                'title': 'Organic Certification Compliance',
                'description': 'Maintain organic certification standards if applicable',
                'category': 'quality',
                'severity': 'medium',
                'requirement_code': 'EU-ORG-001',
                'inspection_frequency_days': 90
            },
            # HACCP Requirements
            {
                'framework_code': 'HACCP',
                'title': 'Critical Control Point Monitoring',
                'description': 'Monitor and document critical control points',
                'category': 'safety',
                'severity': 'critical',
                'requirement_code': 'HACCP-CCP-001',
                'inspection_frequency_days': 1
            },
            {
                'framework_code': 'HACCP',
                'title': 'Hazard Analysis Documentation',
                'description': 'Maintain current hazard analysis documentation',
                'category': 'documentation',
                'severity': 'high',
                'requirement_code': 'HACCP-HAZ-001',
                'required_documentation': ['hazard_analysis', 'control_measures'],
                'inspection_frequency_days': 180
            },
            # Environmental Requirements
            {
                'framework_code': 'FDA',
                'title': 'Waste Water Treatment',
                'description': 'Proper treatment and disposal of production wastewater',
                'category': 'environmental',
                'severity': 'high',
                'requirement_code': 'FDA-WASTE-001',
                'inspection_frequency_days': 30
            },
            # Storage Requirements
            {
                'framework_code': 'FDA',
                'title': 'Storage Temperature Control',
                'description': 'Maintain proper temperature in storage areas',
                'category': 'storage',
                'severity': 'medium',
                'requirement_code': 'FDA-STOR-001',
                'min_value': 10.0,
                'max_value': 18.0,
                'inspection_frequency_days': 14
            }
        ]
        
        requirements_created = 0
        for req_data in requirements_data:
            framework_code = req_data.pop('framework_code')
            try:
                framework = RegulatoryFramework.objects.get(code=framework_code)
                req_data['framework'] = framework
                req_data['effective_date'] = date.today()
                
                requirement, created = ComplianceRequirement.objects.get_or_create(
                    framework=framework,
                    requirement_code=req_data['requirement_code'],
                    defaults=req_data
                )
                if created:
                    requirements_created += 1
                    self.stdout.write(f'Created requirement: {requirement.title}')
                    
            except RegulatoryFramework.DoesNotExist:
                self.stdout.write(
                    self.style.ERROR(f'Framework {framework_code} not found')
                )
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully loaded {frameworks_created} frameworks and {requirements_created} requirements'
            )
        )