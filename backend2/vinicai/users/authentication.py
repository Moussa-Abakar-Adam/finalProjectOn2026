from django.contrib.auth.backends import ModelBackend
from .models import CustomUser

class RoleBasedAuthBackend(ModelBackend):
    def authenticate(self, request, username=None, password=None, **kwargs):
        user = super().authenticate(request, username, password, **kwargs)
        if user and user.is_active and user.is_approved:
            return user
        return None
    
    def has_perm(self, user_obj, perm, obj=None):
        # Admins have all permissions
        if user_obj.role == 'admin':
            return True
            
        # Check role-based permissions
        if perm.startswith('production.') and user_obj.role == 'production':
            return True
            
        if perm.startswith('inventory.') and user_obj.role == 'inventory':
            return True
            
        if perm.startswith('analytics.') and user_obj.role == 'analytics':
            return True
        
        if perm.startswith('customer.') and user_obj.role == 'customer':
            return True
            
        return super().has_perm(user_obj, perm, obj)