from datetime import timezone
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.core.validators import RegexValidator

class CustomUser(AbstractUser):
    ROLE_CHOICES = [
        ('admin', 'Administrator'),
        ('production', 'Production Manager'),
        ('inventory', 'Inventory Manager'),
        ('analytics', 'Analytics Manager'),
        ('retailer', 'Retailer/Distributor'),
        ('viewer', 'Viewer'),
        ('customer', 'Customer'),
        
    ]
    
    # profile_picture = models.ImageField(upload_to='profiles/', null=True, blank=True)
    # department = models.CharField(max_length=50, blank=True)
    # last_activity = models.DateTimeField(null=True, blank=True)
    # notification_preferences = models.JSONField(default=dict)
    
    # def update_last_activity(self):
    #     self.last_activity = timezone.now()
    #     self.save(update_fields=['last_activity'])
        
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='viewer')
    phone = models.CharField(max_length=20, blank=True, validators=[
        RegexValidator(
            regex=r'^\+?1?\d{9,15}$',
            message="Phone number must be entered in the format: '+999999999'. Up to 15 digits allowed."
        )
    ])
    
    @property
    def is_admin(self):
        return self.role == 'admin'
    
    @property
    def is_production_manager(self):
        return self.role == 'production'
    
    phone = models.CharField(max_length=20, blank=True)
    is_approved = models.BooleanField(default=False)  
    date_joined = models.DateTimeField(auto_now_add=True)
    last_updated = models.DateTimeField(auto_now=True)
    email = models.EmailField(unique=True, blank=False, null=False)
    permissions = models.JSONField(default=dict, blank=True)
    admin_expiry = models.DateTimeField(null=True, blank=True)
    original_role = models.CharField(max_length=20, choices=ROLE_CHOICES, blank=True, null=True)

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"
    
    
    def set_password(self, raw_password):
        super().set_password(raw_password)