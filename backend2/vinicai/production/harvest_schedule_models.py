from django.db import models
from django.utils import timezone
from django.core.validators import MinValueValidator, MaxValueValidator
from .models import Vineyard
import requests
import json
from datetime import datetime, timedelta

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
        'auth.User', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='created_harvest_schedules'
    )
    
    class Meta:
        ordering = ['scheduled_date']
        unique_together = ['vineyard', 'scheduled_date']
    
    def save(self, *args, **kwargs):
        """Override save to update AI recommendations on each save"""
        # Update AI recommendations before saving
        if self.vineyard:
            self.update_ai_recommendations()
        super().save(*args, **kwargs)
    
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
            # Mock weather API integration - replace with actual API key
            api_key = "your_weather_api_key"
            if self.vineyard and self.vineyard.location:
                # Simulate weather API call
                weather_data = {
                    'current_temp': 22.5 + (hash(str(self.vineyard.id)) % 10 - 5),
                    'humidity': 65 + (hash(str(self.vineyard.id)) % 20 - 10),
                    'wind_speed': 8.2 + (hash(str(self.vineyard.id)) % 6 - 3),
                    'precipitation_7day': 15.5 + (hash(str(self.vineyard.id)) % 30 - 15),
                    'frost_risk': (hash(str(self.vineyard.id)) % 10) < 2
                }
                
                self.current_temperature = weather_data['current_temp']
                self.humidity = weather_data['humidity']
                self.wind_speed = weather_data['wind_speed']
                self.precipitation_forecast = weather_data['precipitation_7day']
                self.frost_risk = weather_data['frost_risk']
                
                # Update weather forecast JSON
                self.weather_forecast = {
                    'updated_at': timezone.now().isoformat(),
                    'source': 'weather_api',
                    'forecast_days': 7,
                    'data': weather_data
                }
                return weather_data
        except Exception as e:
            print(f"Weather fetch error: {e}")
        return None
    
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
                'recommendations': []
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