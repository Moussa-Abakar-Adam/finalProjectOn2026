from django.utils import timezone
from datetime import timedelta
import logging
from .models import ComplianceCheck, ComplianceViolation, ComplianceAlert, ComplianceRequirement
from production.models import FermentationBatch, FermentationReading

logger = logging.getLogger(__name__)

class FermentationComplianceRules:
    """Wine-type specific compliance rules for fermentation"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
    
    def get_wine_type_rules(self, wine_type):
        """Get compliance rules based on wine type"""
        rules = {
            'red': {
                'temperature': {'min': 18.0, 'max': 28.0, 'optimal_min': 20.0, 'optimal_max': 26.0},
                'humidity': {'min': 60.0, 'max': 80.0, 'optimal_min': 65.0, 'optimal_max': 75.0},
                'ph': {'min': 3.2, 'max': 3.8, 'optimal_min': 3.3, 'optimal_max': 3.6},
                'alcohol_target': {'min': 11.0, 'max': 15.0},
                'fermentation_duration_days': {'min': 7, 'max': 21}
            },
            'white': {
                'temperature': {'min': 12.0, 'max': 18.0, 'optimal_min': 14.0, 'optimal_max': 16.0},
                'humidity': {'min': 60.0, 'max': 80.0, 'optimal_min': 65.0, 'optimal_max': 75.0},
                'ph': {'min': 3.0, 'max': 3.6, 'optimal_min': 3.1, 'optimal_max': 3.4},
                'alcohol_target': {'min': 9.0, 'max': 13.5},
                'fermentation_duration_days': {'min': 10, 'max': 30}
            },
            'rose': {
                'temperature': {'min': 15.0, 'max': 22.0, 'optimal_min': 16.0, 'optimal_max': 20.0},
                'humidity': {'min': 60.0, 'max': 80.0, 'optimal_min': 65.0, 'optimal_max': 75.0},
                'ph': {'min': 3.1, 'max': 3.7, 'optimal_min': 3.2, 'optimal_max': 3.5},
                'alcohol_target': {'min': 10.0, 'max': 14.0},
                'fermentation_duration_days': {'min': 8, 'max': 25}
            },
            'sparkling': {
                'temperature': {'min': 10.0, 'max': 16.0, 'optimal_min': 12.0, 'optimal_max': 14.0},
                'humidity': {'min': 65.0, 'max': 85.0, 'optimal_min': 70.0, 'optimal_max': 80.0},
                'ph': {'min': 2.9, 'max': 3.4, 'optimal_min': 3.0, 'optimal_max': 3.2},
                'alcohol_target': {'min': 10.5, 'max': 12.5},
                'fermentation_duration_days': {'min': 14, 'max': 45}
            }
        }
        
        return rules.get(wine_type, rules['red'])  # Default to red wine rules
    
    def check_real_time_compliance(self, reading):
        """Check real-time compliance for a fermentation reading"""
        batch = reading.batch
        wine_rules = self.get_wine_type_rules(batch.wine_type)
        
        violations = []
        alerts = []
        compliant = True
        
        # Check temperature compliance
        temp_violation = self._check_temperature_compliance(reading, wine_rules['temperature'])
        if temp_violation:
            violations.append(temp_violation)
            compliant = False
        
        # Check humidity compliance
        humidity_violation = self._check_humidity_compliance(reading, wine_rules['humidity'])
        if humidity_violation:
            violations.append(humidity_violation)
            compliant = False
        
        # Check pH compliance
        if reading.ph_level:
            ph_violation = self._check_ph_compliance(reading, wine_rules['ph'])
            if ph_violation:
                violations.append(ph_violation)
                compliant = False
        
        # Check sugar progression
        sugar_violation = self._check_sugar_progression(reading)
        if sugar_violation:
            violations.append(sugar_violation)
            compliant = False
        
        # Check fermentation duration
        duration_alert = self._check_fermentation_duration(batch, wine_rules['fermentation_duration_days'])
        if duration_alert:
            alerts.append(duration_alert)
        
        return {
            'compliant': compliant,
            'violations': violations,
            'alerts': alerts,
            'wine_type': batch.wine_type,
            'rules_applied': wine_rules
        }
    
    def _check_temperature_compliance(self, reading, temp_rules):
        """Check temperature compliance"""
        temp = reading.temperature
        
        if temp < temp_rules['min'] or temp > temp_rules['max']:
            severity = 'critical' if (temp < temp_rules['min'] - 3 or temp > temp_rules['max'] + 3) else 'major'
            return {
                'parameter': 'temperature',
                'value': temp,
                'expected_range': f"{temp_rules['min']}-{temp_rules['max']}°C",
                'severity': severity,
                'message': f"Temperature {temp}°C outside acceptable range for {reading.batch.get_wine_type_display()}"
            }
        
        # Check if outside optimal range (warning)
        if temp < temp_rules['optimal_min'] or temp > temp_rules['optimal_max']:
            return {
                'parameter': 'temperature',
                'value': temp,
                'expected_range': f"{temp_rules['optimal_min']}-{temp_rules['optimal_max']}°C (optimal)",
                'severity': 'minor',
                'message': f"Temperature {temp}°C outside optimal range for {reading.batch.get_wine_type_display()}"
            }
        
        return None
    
    def _check_humidity_compliance(self, reading, humidity_rules):
        """Check humidity compliance"""
        humidity = reading.humidity
        
        if humidity < humidity_rules['min'] or humidity > humidity_rules['max']:
            severity = 'major' if (humidity < humidity_rules['min'] - 10 or humidity > humidity_rules['max'] + 10) else 'minor'
            return {
                'parameter': 'humidity',
                'value': humidity,
                'expected_range': f"{humidity_rules['min']}-{humidity_rules['max']}%",
                'severity': severity,
                'message': f"Humidity {humidity}% outside acceptable range"
            }
        
        return None
    
    def _check_ph_compliance(self, reading, ph_rules):
        """Check pH compliance"""
        ph = reading.ph_level
        
        if ph < ph_rules['min'] or ph > ph_rules['max']:
            severity = 'major' if (ph < ph_rules['min'] - 0.2 or ph > ph_rules['max'] + 0.2) else 'minor'
            return {
                'parameter': 'ph_level',
                'value': ph,
                'expected_range': f"{ph_rules['min']}-{ph_rules['max']}",
                'severity': severity,
                'message': f"pH {ph} outside acceptable range for {reading.batch.get_wine_type_display()}"
            }
        
        return None
    
    def _check_sugar_progression(self, reading):
        """Check sugar progression compliance"""
        if not reading.sugar_content:
            return None
        
        # Get previous readings to check progression
        previous_readings = FermentationReading.objects.filter(
            batch=reading.batch,
            timestamp__lt=reading.timestamp,
            sugar_content__isnull=False
        ).order_by('-timestamp')[:3]
        
        if len(previous_readings) >= 2:
            # Check if sugar is consistently not decreasing
            recent_values = [reading.sugar_content] + [r.sugar_content for r in previous_readings]
            
            # Sugar should generally decrease over time
            increasing_count = 0
            for i in range(len(recent_values) - 1):
                if recent_values[i] > recent_values[i + 1]:
                    increasing_count += 1
            
            # If sugar increased in more than half of recent readings
            if increasing_count > len(recent_values) // 2:
                return {
                    'parameter': 'sugar_progression',
                    'value': reading.sugar_content,
                    'severity': 'minor',
                    'message': f"Sugar content not decreasing as expected - possible stuck fermentation"
                }
        
        return None
    
    def _check_fermentation_duration(self, batch, duration_rules):
        """Check fermentation duration"""
        if batch.completed:
            return None
        
        days_elapsed = (timezone.now() - batch.start_date).days
        
        if days_elapsed > duration_rules['max']:
            return {
                'type': 'duration_exceeded',
                'days_elapsed': days_elapsed,
                'max_expected': duration_rules['max'],
                'message': f"Fermentation duration ({days_elapsed} days) exceeds maximum expected ({duration_rules['max']} days)"
            }
        
        # Warning when approaching maximum duration
        if days_elapsed > duration_rules['max'] * 0.8:
            return {
                'type': 'duration_warning',
                'days_elapsed': days_elapsed,
                'max_expected': duration_rules['max'],
                'message': f"Fermentation approaching maximum duration ({days_elapsed}/{duration_rules['max']} days)"
            }
        
        return None
    
    def validate_batch_setup(self, batch):
        """Validate batch setup against wine type requirements"""
        wine_rules = self.get_wine_type_rules(batch.wine_type)
        issues = []
        
        # Check target temperature
        if batch.target_temperature < wine_rules['temperature']['min'] or batch.target_temperature > wine_rules['temperature']['max']:
            issues.append({
                'parameter': 'target_temperature',
                'value': batch.target_temperature,
                'expected_range': f"{wine_rules['temperature']['min']}-{wine_rules['temperature']['max']}°C",
                'severity': 'major',
                'message': f"Target temperature not suitable for {batch.get_wine_type_display()}"
            })
        
        # Check target humidity
        if batch.target_humidity < wine_rules['humidity']['min'] or batch.target_humidity > wine_rules['humidity']['max']:
            issues.append({
                'parameter': 'target_humidity',
                'value': batch.target_humidity,
                'expected_range': f"{wine_rules['humidity']['min']}-{wine_rules['humidity']['max']}%",
                'severity': 'minor',
                'message': f"Target humidity not optimal for {batch.get_wine_type_display()}"
            })
        
        return {
            'valid': len(issues) == 0,
            'issues': issues,
            'wine_type': batch.wine_type,
            'rules_applied': wine_rules
        }
    
    def get_compliance_recommendations(self, batch):
        """Get compliance recommendations for a batch"""
        wine_rules = self.get_wine_type_rules(batch.wine_type)
        recommendations = []
        
        # Temperature recommendations
        if batch.target_temperature != (wine_rules['temperature']['optimal_min'] + wine_rules['temperature']['optimal_max']) / 2:
            optimal_temp = (wine_rules['temperature']['optimal_min'] + wine_rules['temperature']['optimal_max']) / 2
            recommendations.append({
                'type': 'temperature_optimization',
                'current': batch.target_temperature,
                'recommended': optimal_temp,
                'reason': f"Optimal temperature for {batch.get_wine_type_display()} fermentation"
            })
        
        # Humidity recommendations
        if batch.target_humidity != (wine_rules['humidity']['optimal_min'] + wine_rules['humidity']['optimal_max']) / 2:
            optimal_humidity = (wine_rules['humidity']['optimal_min'] + wine_rules['humidity']['optimal_max']) / 2
            recommendations.append({
                'type': 'humidity_optimization',
                'current': batch.target_humidity,
                'recommended': optimal_humidity,
                'reason': f"Optimal humidity for {batch.get_wine_type_display()} fermentation"
            })
        
        # Duration expectations
        recommendations.append({
            'type': 'duration_expectation',
            'expected_range': f"{wine_rules['fermentation_duration_days']['min']}-{wine_rules['fermentation_duration_days']['max']} days",
            'reason': f"Expected fermentation duration for {batch.get_wine_type_display()}"
        })
        
        return recommendations