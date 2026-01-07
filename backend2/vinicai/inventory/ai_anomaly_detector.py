import numpy as np
from datetime import datetime, timedelta
from django.utils import timezone
from .aging_models import AgingAnomaly, AgingReading

class WineAgingAnomalyDetector:
    """AI-powered anomaly detection for wine aging process"""
    
    def __init__(self):
        # Optimal ranges for wine aging
        self.optimal_ranges = {
            'temperature': {'min': 12.0, 'max': 18.0, 'ideal': 15.0},
            'humidity': {'min': 70.0, 'max': 80.0, 'ideal': 75.0},
            'ph_level': {'min': 3.2, 'max': 3.8, 'ideal': 3.5},
        }
        
        # Thresholds for anomaly detection
        self.thresholds = {
            'minor_deviation': 0.1,  # 10% deviation
            'major_deviation': 0.2,  # 20% deviation
            'critical_deviation': 0.3,  # 30% deviation
        }
    
    def detect_anomalies(self, aging_batch):
        """Detect anomalies in wine aging batch"""
        anomalies = []
        
        # Get recent readings (last 24 hours)
        recent_readings = aging_batch.readings.filter(
            timestamp__gte=timezone.now() - timedelta(hours=24)
        ).order_by('-timestamp')
        
        if not recent_readings.exists():
            return anomalies
        
        latest_reading = recent_readings.first()
        
        # Check temperature anomalies
        temp_anomaly = self._check_temperature_anomaly(aging_batch, latest_reading)
        if temp_anomaly:
            anomalies.append(temp_anomaly)
        
        # Check humidity anomalies
        humidity_anomaly = self._check_humidity_anomaly(aging_batch, latest_reading)
        if humidity_anomaly:
            anomalies.append(humidity_anomaly)
        
        # Check pH anomalies
        ph_anomaly = self._check_ph_anomaly(aging_batch, latest_reading)
        if ph_anomaly:
            anomalies.append(ph_anomaly)
        
        # Check quality degradation
        quality_anomaly = self._check_quality_degradation(aging_batch, recent_readings)
        if quality_anomaly:
            anomalies.append(quality_anomaly)
        
        # Check for contamination risk
        contamination_anomaly = self._check_contamination_risk(aging_batch, recent_readings)
        if contamination_anomaly:
            anomalies.append(contamination_anomaly)
        
        return anomalies
    
    def _check_temperature_anomaly(self, aging_batch, reading):
        """Check for temperature anomalies"""
        target_temp = aging_batch.target_temperature
        actual_temp = reading.temperature
        
        deviation = abs(actual_temp - target_temp) / target_temp
        
        if deviation > self.thresholds['critical_deviation']:
            severity = 'CRITICAL'
            description = f"Critical temperature deviation: {actual_temp}°C (target: {target_temp}°C)"
            action = "Immediate temperature adjustment required. Check cooling/heating system."
        elif deviation > self.thresholds['major_deviation']:
            severity = 'HIGH'
            description = f"High temperature deviation: {actual_temp}°C (target: {target_temp}°C)"
            action = "Adjust temperature controls within 2 hours."
        elif deviation > self.thresholds['minor_deviation']:
            severity = 'MEDIUM'
            description = f"Temperature slightly off target: {actual_temp}°C (target: {target_temp}°C)"
            action = "Monitor temperature closely and adjust if trend continues."
        else:
            return None
        
        return {
            'type': 'TEMPERATURE',
            'severity': severity,
            'description': description,
            'action': action,
            'expected_value': target_temp,
            'actual_value': actual_temp,
            'deviation_percentage': deviation * 100,
            'confidence': 0.95
        }
    
    def _check_humidity_anomaly(self, aging_batch, reading):
        """Check for humidity anomalies"""
        target_humidity = aging_batch.target_humidity
        actual_humidity = reading.humidity
        
        deviation = abs(actual_humidity - target_humidity) / target_humidity
        
        if deviation > self.thresholds['critical_deviation']:
            severity = 'CRITICAL'
            description = f"Critical humidity deviation: {actual_humidity}% (target: {target_humidity}%)"
            action = "Immediate humidity adjustment required. Risk of mold or over-drying."
        elif deviation > self.thresholds['major_deviation']:
            severity = 'HIGH'
            description = f"High humidity deviation: {actual_humidity}% (target: {target_humidity}%)"
            action = "Adjust humidity controls within 4 hours."
        elif deviation > self.thresholds['minor_deviation']:
            severity = 'MEDIUM'
            description = f"Humidity slightly off target: {actual_humidity}% (target: {target_humidity}%)"
            action = "Monitor humidity levels and adjust if needed."
        else:
            return None
        
        return {
            'type': 'HUMIDITY',
            'severity': severity,
            'description': description,
            'action': action,
            'expected_value': target_humidity,
            'actual_value': actual_humidity,
            'deviation_percentage': deviation * 100,
            'confidence': 0.90
        }
    
    def _check_ph_anomaly(self, aging_batch, reading):
        """Check for pH level anomalies"""
        target_ph = aging_batch.target_ph
        actual_ph = reading.ph_level
        
        deviation = abs(actual_ph - target_ph) / target_ph
        
        if deviation > self.thresholds['major_deviation']:
            severity = 'HIGH'
            description = f"Significant pH deviation: {actual_ph} (target: {target_ph})"
            action = "pH adjustment may be needed. Consult winemaker."
        elif deviation > self.thresholds['minor_deviation']:
            severity = 'MEDIUM'
            description = f"pH slightly off target: {actual_ph} (target: {target_ph})"
            action = "Monitor pH levels closely."
        else:
            return None
        
        return {
            'type': 'PH_LEVEL',
            'severity': severity,
            'description': description,
            'action': action,
            'expected_value': target_ph,
            'actual_value': actual_ph,
            'deviation_percentage': deviation * 100,
            'confidence': 0.85
        }
    
    def _check_quality_degradation(self, aging_batch, readings):
        """Check for quality degradation trends"""
        if len(readings) < 3:
            return None
        
        # Calculate quality trend over recent readings
        quality_scores = [r.overall_quality for r in readings[:5]]
        
        if len(quality_scores) < 3:
            return None
        
        # Check for declining trend
        trend = np.polyfit(range(len(quality_scores)), quality_scores, 1)[0]
        
        if trend < -2.0:  # Quality dropping by more than 2 points per reading
            return {
                'type': 'QUALITY_DROP',
                'severity': 'HIGH',
                'description': f"Quality degradation detected. Current score: {quality_scores[0]:.1f}",
                'action': "Investigate cause of quality decline. Check environmental conditions.",
                'expected_value': quality_scores[-1],
                'actual_value': quality_scores[0],
                'deviation_percentage': abs(trend) * 10,
                'confidence': 0.80
            }
        
        return None
    
    def _check_contamination_risk(self, aging_batch, readings):
        """Check for contamination risk indicators"""
        latest_reading = readings[0]
        
        # Check for unusual pH + temperature combination
        if (latest_reading.ph_level > 4.0 and latest_reading.temperature > 20.0):
            return {
                'type': 'CONTAMINATION',
                'severity': 'CRITICAL',
                'description': "High contamination risk: elevated pH and temperature",
                'action': "Immediate inspection required. Test for bacterial contamination.",
                'expected_value': 3.5,
                'actual_value': latest_reading.ph_level,
                'deviation_percentage': 25.0,
                'confidence': 0.75
            }
        
        return None
    
    def create_anomaly_record(self, aging_batch, anomaly_data):
        """Create anomaly record in database"""
        return AgingAnomaly.objects.create(
            aging_batch=aging_batch,
            anomaly_type=anomaly_data['type'],
            severity=anomaly_data['severity'],
            description=anomaly_data['description'],
            recommended_action=anomaly_data['action'],
            expected_value=anomaly_data.get('expected_value'),
            actual_value=anomaly_data.get('actual_value'),
            deviation_percentage=anomaly_data.get('deviation_percentage'),
            confidence_score=anomaly_data.get('confidence', 0.0)
        )