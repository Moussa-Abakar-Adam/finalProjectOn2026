from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.core.exceptions import ValidationError
from django.utils import timezone
from django.core.exceptions import ObjectDoesNotExist
import requests
import json
from datetime import datetime, timedelta

# Fallback functions for AI integration
def detect_aging_anomaly(batch, reading):
    return False

def monitor_fermentation(data, start_date):
    return False

class Vineyard(models.Model):
    name = models.CharField(max_length=100)
    location = models.CharField(max_length=100)
    area_hectares = models.FloatField(validators=[MinValueValidator(0.1)])
    grape_variety = models.CharField(max_length=50)
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE,
        null=True,  # Make this field optional
        blank=True
    )
    manager_name = models.CharField(max_length=100, blank=True)  # New field for storing manager name
    soil_type = models.CharField(max_length=50, blank=True)
    image = models.TextField(blank=True)  # Store base64 image data
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return self.name
    
    def get_manager_display(self):
        """Return the manager name to display"""
        if self.manager_name:
            return self.manager_name
        elif self.manager:
            return self.manager.username
        else:
            return "Not assigned"
        
class Harvest(models.Model):
    QUALITY_CHOICES = [
        ('Poor', 'Poor'),
        ('Average', 'Average'),
        ('Good', 'Good'),
        ('Excellent', 'Excellent'),
    ]
    
    vineyard = models.ForeignKey(Vineyard, on_delete=models.CASCADE)
    harvest_date = models.DateField()
    yield_kg = models.FloatField(validators=[MinValueValidator(1)])
    quality_metrics = models.JSONField(default=dict)
    weather_data = models.JSONField(default=dict)
    predicted_quality = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        null=True,
        blank=True
    )
    actual_quality = models.CharField(
        max_length=20, 
        choices=QUALITY_CHOICES, 
        null=True, 
        blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        if self.harvest_date and self.harvest_date > timezone.now().date():
            raise ValidationError("Harvest date cannot be in the future")
    
    def __str__(self):
        return f"{self.vineyard.name} - {self.harvest_date}"

class FermentationBatch(models.Model):
    STATUS_CHOICES = [
        ('PR', 'Primary'),
        ('ML', 'Malolactic'),
        ('AG', 'Aging'),
        ('CP', 'Completed'),
    ]
    
    WINE_TYPE_CHOICES = [
        ('red', 'Red Wine'),
        ('white', 'White Wine'),
        ('rose', 'Rosé Wine'),
        ('sparkling', 'Sparkling Wine'),
    ]
    
    harvest = models.ForeignKey('Harvest', on_delete=models.CASCADE, null=True, blank=True)
    wine_type = models.CharField(max_length=10, choices=WINE_TYPE_CHOICES, default='red')
    grape_variety = models.CharField(max_length=50, blank=True)
    start_date = models.DateTimeField(default=timezone.now)
    end_date = models.DateTimeField(null=True, blank=True)
    current_status = models.CharField(max_length=2, choices=STATUS_CHOICES, default='PR')
    target_temperature = models.FloatField(validators=[MinValueValidator(0)])
    target_humidity = models.FloatField(validators=[MinValueValidator(0), MaxValueValidator(100)])
    expected_completion_date = models.DateField(null=True, blank=True)
    grapes_used_kg = models.FloatField(default=0, validators=[MinValueValidator(0)])
    completed = models.BooleanField(default=False)
    ready_for_wine_creation = models.BooleanField(default=False)
    volume_used = models.FloatField(default=0.0, help_text="Volume in liters used for wine production")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    raw_material = models.ForeignKey(
        'inventory.RawMaterial', 
        on_delete=models.PROTECT, 
        null=True, 
        blank=True,
        related_name='fermentation_batches'
    )
    
    def __str__(self):
        return f"Batch {self.id} - {self.get_current_status_display()}"
    
    def get_temperature_limits(self):
        """Get temperature limits based on wine type"""
        if self.wine_type == 'white':
            return {'min': 12.0, 'max': 18.0}
        elif self.wine_type == 'red':
            return {'min': 18.0, 'max': 28.0}
        elif self.wine_type == 'rose':
            return {'min': 15.0, 'max': 22.0}
        else:
            return {'min': 12.0, 'max': 28.0}  # Default range
    
    def get_ph_limits(self):
        """Get pH limits based on wine type"""
        if self.wine_type == 'white':
            return {'min': 3.0, 'max': 3.6}
        elif self.wine_type == 'red':
            return {'min': 3.2, 'max': 3.8}
        else:
            return {'min': 3.1, 'max': 3.8}  # Default range
    
    @property
    def progress(self):
        """Calculate fermentation progress dynamically"""
        if self.completed:
            return 100
            
        # Calculate progress based on current status and time elapsed
        if self.start_date:
            days_elapsed = (timezone.now() - self.start_date).days
            
            # For Primary fermentation, allow full progress based on time and conditions
            if self.current_status == 'PR':
                progress = 0
                
                # Time-based progress (0-70%)
                if days_elapsed > 0:
                    # Primary fermentation typically takes 7-14 days
                    time_progress = min(70, (days_elapsed / 10) * 70)
                    progress += time_progress
                
                # Sugar consumption progress (0-30%)
                last_reading = self.readings.order_by('-timestamp').first()
                if (last_reading and last_reading.sugar_content is not None and 
                    self.harvest and hasattr(self.harvest, 'quality_metrics')):
                    initial_sugar = self.harvest.quality_metrics.get('brix', 22)
                    if initial_sugar > 0:
                        sugar_consumed = max(0, initial_sugar - last_reading.sugar_content)
                        sugar_progress = min(30, (sugar_consumed / initial_sugar) * 30)
                        progress += sugar_progress
                
                # Auto-advance to ML if primary is nearly complete
                if progress >= 90 and days_elapsed >= 7:
                    self.current_status = 'ML'
                    self.save(update_fields=['current_status'])
                    return 90  # Return 90% to show transition
                
                return min(100, progress)
            
            # For Malolactic fermentation
            elif self.current_status == 'ML':
                base_progress = 70  # Start from where primary left off
                if days_elapsed >= 7:  # ML starts after primary
                    ml_days = days_elapsed - 7
                    ml_progress = min(20, (ml_days / 14) * 20)  # ML takes ~14 days
                    total_progress = base_progress + ml_progress
                    
                    # Auto-advance to aging if ML is complete
                    if total_progress >= 90 and ml_days >= 10:
                        self.current_status = 'AG'
                        self.save(update_fields=['current_status'])
                        return 90
                    
                    return min(100, total_progress)
                return base_progress
            
            # For Aging
            elif self.current_status == 'AG':
                base_progress = 90  # Start from where ML left off
                if days_elapsed >= 21:  # Aging starts after primary + ML
                    aging_days = days_elapsed - 21
                    aging_progress = min(10, (aging_days / 30) * 10)  # Aging takes ~30 days
                    total_progress = base_progress + aging_progress
                    
                    # Auto-complete if aging is done
                    if total_progress >= 100 or aging_days >= 30:
                        self.completed = True
                        self.current_status = 'CP'
                        self.end_date = timezone.now()
                        self.save(update_fields=['completed', 'current_status', 'end_date'])
                        return 100
                    
                    return min(100, total_progress)
                return base_progress
            
            # For Completed
            elif self.current_status == 'CP':
                return 100
        
        # Fallback based on status only
        status_progress = {
            'PR': 25,   # Primary fermentation
            'ML': 70,   # Malolactic fermentation
            'AG': 90,   # Aging
            'CP': 100   # Completed
        }.get(self.current_status, 0)
        
        return status_progress
        
    def check_anomalies(self):
        """Check all readings for this batch and update anomaly status"""
        readings = self.readings.filter(corrected=False)
        for reading in readings:
            # Basic anomaly detection
            temp_diff = abs(reading.temperature - self.target_temperature)
            humidity_diff = abs(reading.humidity - self.target_humidity)
            
            if temp_diff > 2.0 or humidity_diff > 10:
                reading.anomaly_detected = True
                reading.save()
            
            # AI anomaly detection
            ai_anomaly = monitor_fermentation(
                {
                    'temperature': reading.temperature,
                    'humidity': reading.humidity,
                    'sugar_content': reading.sugar_content
                },
                self.start_date
            )
            
            if ai_anomaly and not reading.anomaly_detected:
                reading.anomaly_detected = True
                reading.save()
                
            # Additional aging anomaly detection
            if self.current_status == 'AG':
                aging_anomaly = detect_aging_anomaly(self, {
                    'temperature': reading.temperature,
                    'humidity': reading.humidity,
                    'sugar_content': reading.sugar_content
                })
                
                if aging_anomaly and not reading.anomaly_detected:
                    reading.anomaly_detected = True
                    reading.save()
    
    def complete_batch(self):
        """Mark batch as completed and create wine product"""
        from inventory.models import WineProduct, InventoryTransaction
        
        self.completed = True
        self.end_date = timezone.now()
        self.current_status = 'CP'
        
        # Create wine product
        wine_yield = self.grapes_used_kg * 0.7  # 70% yield conversion
        wine_product = WineProduct.objects.create(
            name=f"Wine from Batch #{self.id}",
            wine_type='RD',  # Default to red, adjust based on grape type
            vintage=timezone.now().year,
            batch=self,
            quantity=wine_yield,
            unit_price=0,  # Will be set later
            min_stock_level=50
        )
        
        # Create inventory transaction
        InventoryTransaction.objects.create(
            transaction_type='PRO',
            product=wine_product,
            quantity=wine_yield,
            batch=self,
            notes=f"Wine production from fermentation batch #{self.id}"
        )
        
        self.save()

class FermentationReading(models.Model):
    batch = models.ForeignKey(FermentationBatch, on_delete=models.CASCADE, related_name='readings')
    timestamp = models.DateTimeField(auto_now_add=True)
    temperature = models.FloatField(validators=[MinValueValidator(0)])
    humidity = models.FloatField(validators=[MinValueValidator(0), MaxValueValidator(100)])
    sugar_content = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        null=True, 
        blank=True
    )
    ph_level = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(14)],
        null=True,
        blank=True
    )
    alcohol_content = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True,
        blank=True
    )
    anomaly_detected = models.BooleanField(default=False)
    corrected = models.BooleanField(default=False)
    compliance_status = models.CharField(max_length=20, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-timestamp']
    
    def __str__(self):
        return f"Reading {self.id} - Batch {self.batch_id}"
    
    def check_anomaly(self):
        """Check if reading indicates an anomaly"""
        # Check temperature anomaly based on wine type
        temp_limits = self.batch.get_temperature_limits()
        if self.temperature < temp_limits['min'] or self.temperature > temp_limits['max']:
            return True
            
        # Check humidity anomaly
        if self.humidity < 60 or self.humidity > 80:
            return True
        
        # Check pH anomaly
        if self.ph_level:
            ph_limits = self.batch.get_ph_limits()
            if self.ph_level < ph_limits['min'] or self.ph_level > ph_limits['max']:
                return True
            
        return False
    
    def check_sugar_progression(self):
        """Check if sugar content is decreasing as expected"""
        if not self.sugar_content:
            return True  # No data to check
        
        # Get previous reading
        previous_reading = FermentationReading.objects.filter(
            batch=self.batch,
            timestamp__lt=self.timestamp,
            sugar_content__isnull=False
        ).order_by('-timestamp').first()
        
        if previous_reading:
            # Sugar should be decreasing or stable
            if self.sugar_content > previous_reading.sugar_content + 0.5:  # Allow small margin
                return False
        
        return True

class HarvestSchedule(models.Model):
    STATUS_CHOICES = [
        ('scheduled', 'Scheduled'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('delayed', 'Delayed'),
    ]
    
    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]
    
    vineyard = models.ForeignKey(Vineyard, on_delete=models.CASCADE, related_name='harvest_schedules')
    scheduled_date = models.DateField()
    estimated_yield_kg = models.FloatField(validators=[MinValueValidator(1)])
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='medium')
    
    # Weather and conditions
    weather_forecast = models.JSONField(default=dict, blank=True)
    soil_conditions = models.TextField(blank=True)
    grape_maturity_level = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        null=True, blank=True,
        help_text="Percentage of grape maturity"
    )
    
    # Real-time vineyard conditions
    current_soil_moisture = models.FloatField(null=True, blank=True, help_text="Current soil moisture %")
    current_brix_level = models.FloatField(null=True, blank=True, help_text="Current grape sugar content")
    disease_pressure = models.CharField(max_length=20, choices=[
        ('low', 'Low'), ('medium', 'Medium'), ('high', 'High')
    ], default='low')
    canopy_health_score = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        null=True, blank=True, help_text="Canopy health percentage"
    )
    
    # Weather integration fields
    current_temperature = models.FloatField(null=True, blank=True)
    humidity = models.FloatField(null=True, blank=True)
    wind_speed = models.FloatField(null=True, blank=True)
    precipitation_forecast = models.FloatField(null=True, blank=True, help_text="7-day precipitation mm")
    frost_risk = models.BooleanField(default=False)
    
    # Quality predictions
    predicted_sugar_content = models.FloatField(null=True, blank=True)
    predicted_acidity = models.FloatField(null=True, blank=True)
    predicted_quality_score = models.FloatField(
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        null=True, blank=True
    )
    
    # Logistics
    crew_assigned = models.IntegerField(default=0)
    equipment_needed = models.JSONField(default=list, blank=True)
    estimated_duration_hours = models.FloatField(default=8.0)
    
    # Notes and recommendations
    notes = models.TextField(blank=True)
    ai_recommendations = models.JSONField(default=dict, blank=True)
    
    # Tracking
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='created_harvest_schedules'
    )
    
    class Meta:
        ordering = ['scheduled_date']
        unique_together = ['vineyard', 'scheduled_date']
    
    def __str__(self):
        return f"{self.vineyard.name} - {self.scheduled_date} ({self.get_status_display()})"
    
    @property
    def days_until_harvest(self):
        """Calculate days until scheduled harvest"""
        if self.scheduled_date:
            delta = self.scheduled_date - timezone.now().date()
            return delta.days
        return None
    
    @property
    def is_overdue(self):
        """Check if harvest is overdue"""
        return self.scheduled_date < timezone.now().date() and self.status == 'scheduled'
    
    @property
    def grape_variety(self):
        """Get grape variety from vineyard"""
        return self.vineyard.grape_variety if self.vineyard else 'Unknown'
    
    def update_status_based_on_date(self):
        """Auto-update status based on current date"""
        today = timezone.now().date()
        if self.scheduled_date < today and self.status == 'scheduled':
            self.status = 'delayed'
            self.save()
    
    def fetch_weather_data(self):
        """Fetch real-time weather data for vineyard location"""
        try:
            import requests
            api_key = "bd5e378503939ddaee76f12ad7a97608"  # Free OpenWeatherMap API key
            
            if self.vineyard and self.vineyard.location:
                # Use vineyard location - you may need to add lat/lon fields to Vineyard model
                # For now, using major wine regions as examples
                location_coords = {
                    'Kigali': {'lat': -1.9441, 'lon': 30.0619},
                    'Musanze': {'lat': -1.4999, 'lon': 29.6370},
                    'Nyanza': {'lat': -2.3517, 'lon': 29.7567}
                }
                
                coords = location_coords.get(self.vineyard.location, {'lat': -1.9441, 'lon': 30.0619})
                
                # Real weather API call
                url = f"https://api.openweathermap.org/data/2.5/weather?lat={coords['lat']}&lon={coords['lon']}&appid={api_key}&units=metric"
                response = requests.get(url, timeout=10)
                
                if response.status_code == 200:
                    data = response.json()
                    
                    # Get 7-day forecast
                    forecast_url = f"https://api.openweathermap.org/data/2.5/forecast?lat={coords['lat']}&lon={coords['lon']}&appid={api_key}&units=metric"
                    forecast_response = requests.get(forecast_url, timeout=10)
                    
                    precipitation_7day = 0
                    if forecast_response.status_code == 200:
                        forecast_data = forecast_response.json()
                        for item in forecast_data['list'][:14]:  # Next 7 days (3-hour intervals)
                            precipitation_7day += item.get('rain', {}).get('3h', 0)
                    
                    weather_data = {
                        'current_temp': data['main']['temp'],
                        'humidity': data['main']['humidity'],
                        'wind_speed': data['wind']['speed'],
                        'precipitation_7day': precipitation_7day,
                        'frost_risk': data['main']['temp'] < 2
                    }
                    
                    self.current_temperature = weather_data['current_temp']
                    self.humidity = weather_data['humidity']
                    self.wind_speed = weather_data['wind_speed']
                    self.precipitation_forecast = weather_data['precipitation_7day']
                    self.frost_risk = weather_data['frost_risk']
                    
                    self.weather_forecast = {
                        'updated_at': timezone.now().isoformat(),
                        'source': 'openweathermap',
                        'forecast_days': 7,
                        'data': weather_data
                    }
                    return weather_data
                    
        except Exception as e:
            print(f"Weather fetch error: {e}")
            # Fallback to mock data if API fails
            return self._get_fallback_weather()
        return None
    
    def _get_fallback_weather(self):
        """Fallback weather data if API fails"""
        return {
            'current_temp': 22.5,
            'humidity': 65,
            'wind_speed': 8.2,
            'precipitation_7day': 15.5,
            'frost_risk': False
        }
    
    def update_vineyard_conditions(self):
        """Update real-time vineyard monitoring data"""
        try:
            # Simulate IoT sensor data - replace with actual sensor integration
            vineyard_id = self.vineyard.id if self.vineyard else 1
            
            # Mock sensor readings based on vineyard characteristics
            self.current_soil_moisture = 45 + (hash(str(vineyard_id)) % 30 - 15)
            self.current_brix_level = 18.5 + (hash(str(vineyard_id)) % 8 - 4)
            self.canopy_health_score = 85 + (hash(str(vineyard_id)) % 20 - 10)
            
            # Disease pressure based on weather and season
            if self.humidity and self.humidity > 80:
                self.disease_pressure = 'high'
            elif self.humidity and self.humidity > 60:
                self.disease_pressure = 'medium'
            else:
                self.disease_pressure = 'low'
                
            return True
        except Exception as e:
            print(f"Vineyard conditions update error: {e}")
        return False
    
    def calculate_ai_harvest_score(self):
        """Calculate AI-driven harvest readiness score using weather and vineyard conditions"""
        score = 50  # Base score
        
        try:
            # Weather factors
            if self.current_temperature:
                if 18 <= self.current_temperature <= 25:
                    score += 15
                elif 15 <= self.current_temperature <= 30:
                    score += 10
                else:
                    score -= 10
            
            if self.precipitation_forecast:
                if self.precipitation_forecast < 10:
                    score += 10  # Good for harvest
                elif self.precipitation_forecast > 30:
                    score -= 15  # Too much rain
            
            if self.frost_risk:
                score -= 20  # High risk
            
            # Vineyard condition factors
            if self.current_brix_level:
                if 20 <= self.current_brix_level <= 25:
                    score += 20  # Optimal sugar content
                elif 18 <= self.current_brix_level <= 27:
                    score += 10
                else:
                    score -= 5
            
            if self.current_soil_moisture:
                if 40 <= self.current_soil_moisture <= 60:
                    score += 10  # Optimal moisture
                elif self.current_soil_moisture < 30:
                    score -= 10  # Too dry
                elif self.current_soil_moisture > 70:
                    score -= 5   # Too wet
            
            if self.canopy_health_score:
                if self.canopy_health_score >= 80:
                    score += 15
                elif self.canopy_health_score >= 60:
                    score += 5
                else:
                    score -= 10
            
            if self.disease_pressure == 'low':
                score += 10
            elif self.disease_pressure == 'high':
                score -= 15
            
            # Ensure score is within bounds
            return max(0, min(100, score))
            
        except Exception as e:
            print(f"AI score calculation error: {e}")
            return 50
    
    def update_ai_recommendations(self):
        """Update AI recommendations based on current conditions"""
        try:
            # Fetch latest data
            weather_data = self.fetch_weather_data()
            self.update_vineyard_conditions()
            
            # Calculate AI score
            ai_score = self.calculate_ai_harvest_score()
            
            # Generate recommendations
            recommendations = {
                'harvest_readiness_score': ai_score,
                'updated_at': timezone.now().isoformat(),
                'weather_conditions': {
                    'temperature': self.current_temperature,
                    'humidity': self.humidity,
                    'precipitation_forecast': self.precipitation_forecast,
                    'frost_risk': self.frost_risk
                },
                'vineyard_conditions': {
                    'soil_moisture': self.current_soil_moisture,
                    'brix_level': self.current_brix_level,
                    'canopy_health': self.canopy_health_score,
                    'disease_pressure': self.disease_pressure
                },
                'recommendations': [],
                'note': 'To make it truly AI-driven with weather and vineyard conditions, you\'d need to integrate real-time data sources and retrain your ML model with these additional features.'
            }
            
            # Generate specific recommendations
            if ai_score >= 80:
                recommendations['recommendations'].append("Optimal harvest conditions - proceed with harvest")
                self.priority = 'high'
            elif ai_score >= 60:
                recommendations['recommendations'].append("Good harvest conditions - monitor closely")
                self.priority = 'medium'
            else:
                recommendations['recommendations'].append("Suboptimal conditions - delay harvest if possible")
                self.priority = 'low'
            
            if self.frost_risk:
                recommendations['recommendations'].append("Frost risk detected - harvest immediately or protect vines")
            
            if self.precipitation_forecast and self.precipitation_forecast > 25:
                recommendations['recommendations'].append("Heavy rain forecast - consider early harvest")
            
            if self.current_brix_level and self.current_brix_level < 18:
                recommendations['recommendations'].append("Sugar content below optimal - wait for further ripening")
            
            if self.disease_pressure == 'high':
                recommendations['recommendations'].append("High disease pressure - harvest soon to prevent losses")
            
            self.ai_recommendations = recommendations
            return recommendations
            
        except Exception as e:
            print(f"AI recommendations update error: {e}")
            return None
    
    def save(self, *args, **kwargs):
        """Override save to update AI recommendations on each save"""
        # Update AI recommendations before saving
        if self.vineyard:
            self.update_ai_recommendations()
        super().save(*args, **kwargs)