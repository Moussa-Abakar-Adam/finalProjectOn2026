"""
Management command to populate sample compliance data for testing
"""
from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
import random
from compliance.models import (
    RegulatoryFramework, ComplianceRequirement, ComplianceCheck,
    ComplianceViolation, ComplianceDocument
)
from production.models import FermentationBatch, Vineyard


class Command(BaseCommand):
    help = 'Populate sample compliance data for testing'

    def add_arguments(self, parser):
        parser.add_argument(
            '--checks',
            type=int,
            default=50,
            help='Number of compliance checks to create'
        )
        parser.add_argument(
            '--violations',
            type=int,
            default=10,
            help='Number of violations to create'
        )

    def handle(self, *args, **options):
        self.stdout.write('Populating compliance data...')
        
        # Create regulatory frameworks
        frameworks = self.create_frameworks()
        
        # Create compliance requirements
        requirements = self.create_requirements(frameworks)
        
        # Create compliance checks
        checks_created = self.create_compliance_checks(requirements, options['checks'])
        
        # Create violations
        violations_created = self.create_violations(options['violations'])
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully created {checks_created} compliance checks and {violations_created} violations'
            )
        )

    def create_frameworks(self):
        """Create regulatory frameworks"""
        frameworks_data = [
            {
                'name': 'Food and Drug Administration',
                'code': 'FDA',
                'description': 'FDA regulations for food and beverage production',
                'country': 'United States',
                'authority': 'U.S. Food and Drug Administration'
            },
            {
                'name': 'Alcohol and Tobacco Tax and Trade Bureau',
                'code': 'TTB',
                'description': 'TTB regulations for alcoholic beverages',
                'country': 'United States',
                'authority': 'U.S. Department of Treasury'
            },
            {
                'name': 'European Union Wine Regulations',
                'code': 'EU-WINE',
                'description': 'EU regulations for wine production and labeling',
                'country': 'European Union',
                'authority': 'European Commission'
            },
            {
                'name': 'Hazard Analysis Critical Control Points',
                'code': 'HACCP',
                'description': 'HACCP food safety management system',
                'country': 'International',
                'authority': 'Codex Alimentarius Commission'
            }
        ]
        
        frameworks = []
        for data in frameworks_data:
            framework, created = RegulatoryFramework.objects.get_or_create(
                code=data['code'],
                defaults=data
            )
            frameworks.append(framework)
            if created:
                self.stdout.write(f'Created framework: {framework.name}')
        
        return frameworks

    def create_requirements(self, frameworks):
        """Create compliance requirements"""
        requirements_data = [
            # FDA Requirements
            {
                'framework': frameworks[0],  # FDA
                'title': 'Temperature Control During Fermentation',
                'description': 'Maintain proper temperature during fermentation process',
                'category': 'production',
                'severity': 'high',
                'requirement_code': 'FDA-TEMP-001',
                'min_value': 15.0,
                'max_value': 30.0,
                'inspection_frequency_days': 7
            },
            {
                'framework': frameworks[0],  # FDA
                'title': 'Production Records Maintenance',
                'description': 'Maintain detailed production records',
                'category': 'documentation',
                'severity': 'medium',
                'requirement_code': 'FDA-DOC-001',
                'required_documentation': ['batch_records', 'temperature_logs'],
                'inspection_frequency_days': 30
            },
            # TTB Requirements
            {
                'framework': frameworks[1],  # TTB
                'title': 'Alcohol Content Verification',
                'description': 'Verify alcohol content meets regulatory standards',
                'category': 'quality',
                'severity': 'high',
                'requirement_code': 'TTB-ALC-001',
                'min_value': 8.5,
                'max_value': 15.0,
                'inspection_frequency_days': 14
            },
            {
                'framework': frameworks[1],  # TTB
                'title': 'Label Compliance',
                'description': 'Ensure labels meet TTB requirements',
                'category': 'labeling',
                'severity': 'medium',
                'requirement_code': 'TTB-LBL-001',
                'inspection_frequency_days': 30
            },
            # EU Wine Requirements
            {
                'framework': frameworks[2],  # EU-WINE
                'title': 'Sulfite Content Control',
                'description': 'Control sulfite levels in wine production',
                'category': 'quality',
                'severity': 'high',
                'requirement_code': 'EU-SUL-001',
                'max_value': 210.0,
                'inspection_frequency_days': 14
            },
            {
                'framework': frameworks[2],  # EU-WINE
                'title': 'Organic Certification Compliance',
                'description': 'Maintain organic certification standards',
                'category': 'environmental',
                'severity': 'medium',
                'requirement_code': 'EU-ORG-001',
                'inspection_frequency_days': 90
            },
            # HACCP Requirements
            {
                'framework': frameworks[3],  # HACCP
                'title': 'Critical Control Point Monitoring',
                'description': 'Monitor critical control points in production',
                'category': 'safety',
                'severity': 'critical',
                'requirement_code': 'HACCP-CCP-001',
                'inspection_frequency_days': 1
            },
            {
                'framework': frameworks[3],  # HACCP
                'title': 'Hazard Analysis Documentation',
                'description': 'Maintain hazard analysis documentation',
                'category': 'documentation',
                'severity': 'high',
                'requirement_code': 'HACCP-DOC-001',
                'required_documentation': ['hazard_analysis', 'ccp_records'],
                'inspection_frequency_days': 30
            }
        ]
        
        requirements = []
        for data in requirements_data:
            data['effective_date'] = timezone.now().date() - timedelta(days=365)
            requirement, created = ComplianceRequirement.objects.get_or_create(
                requirement_code=data['requirement_code'],
                defaults=data
            )
            requirements.append(requirement)
            if created:
                self.stdout.write(f'Created requirement: {requirement.title}')
        
        return requirements

    def create_compliance_checks(self, requirements, num_checks):
        """Create compliance checks"""
        checks_created = 0
        
        # Get available batches and vineyards
        batches = list(FermentationBatch.objects.all()[:10])
        vineyards = list(Vineyard.objects.all()[:5])
        
        for i in range(num_checks):
            requirement = random.choice(requirements)
            
            # Random date within last 90 days
            days_ago = random.randint(1, 90)
            check_date = timezone.now() - timedelta(days=days_ago)
            
            # Random status with 85% compliance rate
            status = 'compliant' if random.random() < 0.85 else 'non-compliant'
            
            # Generate measured value based on requirement
            measured_value = None
            if requirement.min_value and requirement.max_value:
                if status == 'compliant':
                    # Value within range
                    measured_value = random.uniform(requirement.min_value, requirement.max_value)
                else:
                    # Value outside range
                    if random.random() < 0.5:
                        measured_value = requirement.min_value - random.uniform(1, 5)
                    else:
                        measured_value = requirement.max_value + random.uniform(1, 5)
            elif requirement.max_value:
                if status == 'compliant':
                    measured_value = random.uniform(0, requirement.max_value)
                else:
                    measured_value = requirement.max_value + random.uniform(1, 10)
            
            # Random batch and vineyard assignment
            batch = random.choice(batches) if batches and random.random() < 0.7 else None
            vineyard = random.choice(vineyards) if vineyards and random.random() < 0.8 else None
            
            check = ComplianceCheck.objects.create(
                requirement=requirement,
                check_date=check_date,
                status=status,
                measured_value=measured_value,
                batch=batch,
                vineyard=vineyard,
                notes=f'Automated check for {requirement.title}',
                next_check_date=check_date + timedelta(days=requirement.inspection_frequency_days)
            )
            
            checks_created += 1
            
            if i % 10 == 0:
                self.stdout.write(f'Created {i} compliance checks...')
        
        return checks_created

    def create_violations(self, num_violations):
        """Create compliance violations"""
        violations_created = 0
        
        # Get non-compliant compliance checks
        non_compliant_checks = list(ComplianceCheck.objects.filter(status='non-compliant'))
        
        if not non_compliant_checks:
            self.stdout.write('No non-compliant checks found, skipping violation creation')
            return 0
        
        for i in range(min(num_violations, len(non_compliant_checks))):
            check = non_compliant_checks[i]
            
            # Random severity
            severity = random.choice(['minor', 'major', 'critical'])
            
            # Random status
            status = random.choice(['open', 'investigating', 'corrective_action', 'closed'])
            
            # Random dates
            violation_date = check.check_date
            target_resolution_date = violation_date + timedelta(
                days=random.randint(7, 30)
            )
            
            actual_resolution_date = None
            if status == 'closed':
                actual_resolution_date = violation_date + timedelta(
                    days=random.randint(1, 20)
                )
            
            violation = ComplianceViolation.objects.create(
                compliance_check=check,
                violation_date=violation_date,
                severity=severity,
                status=status,
                description=f'Violation detected for {check.requirement.title}',
                root_cause='Process deviation detected during routine monitoring',
                corrective_actions='Immediate corrective action implemented' if status == 'closed' else 'Investigation in progress',
                target_resolution_date=target_resolution_date,
                actual_resolution_date=actual_resolution_date,
                estimated_cost=random.uniform(100, 5000)
            )
            
            violations_created += 1
        
        return violations_created