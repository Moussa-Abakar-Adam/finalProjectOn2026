from rest_framework.permissions import BasePermission
from datetime import datetime, timezone
import logging

logger = logging.getLogger(__name__)

class IsAdminOrHasAdminPrivileges(BasePermission):
    """
    Custom permission to allow access to users who are:
    1. Permanent admin (is_staff=True or email=abakarm974@gmail.com)
    2. Temporary admin (role='admin' with valid admin_expiry)
    """
    
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            logger.info("Permission denied: User not authenticated")
            return False
        
        user = request.user
        logger.info(f"Checking permissions for user {user.username}: role={user.role}, is_staff={user.is_staff}, email={user.email}, admin_expiry={getattr(user, 'admin_expiry', None)}")
        
        # Check if permanent admin
        if user.is_staff or user.email == 'abakarm974@gmail.com':
            logger.info(f"Permission granted: User {user.username} is permanent admin")
            return True
        
        # Check if temporary admin with valid privileges
        if user.role == 'admin':
            # If no expiry date, consider as permanent admin
            if not hasattr(user, 'admin_expiry') or not user.admin_expiry:
                logger.info(f"Permission granted: User {user.username} is admin with no expiry")
                return True
            
            # Check if admin privileges haven't expired
            if user.admin_expiry > datetime.now(timezone.utc):
                logger.info(f"Permission granted: User {user.username} has valid temporary admin privileges")
                return True
            else:
                logger.info(f"Permission denied: User {user.username} admin privileges expired")
                return False
        
        logger.info(f"Permission denied: User {user.username} has no admin privileges")
        return False

class IsOwnerOrAdmin(BasePermission):
    """
    Custom permission to allow users to access their own data or admins to access any data
    """
    
    def has_object_permission(self, request, view, obj):
        # Allow access if user is accessing their own data
        if obj == request.user:
            return True
        
        # Allow access if user has admin privileges
        return IsAdminOrHasAdminPrivileges().has_permission(request, view)

# Legacy permission classes for backward compatibility
class IsAdmin(IsAdminOrHasAdminPrivileges):
    """Alias for IsAdminOrHasAdminPrivileges for backward compatibility"""
    pass

class IsProductionManager(BasePermission):
    """Permission for production managers"""
    
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        # Allow admin users
        if IsAdminOrHasAdminPrivileges().has_permission(request, view):
            return True
        
        # Allow production managers
        return request.user.role == 'production'

class IsInventoryManager(BasePermission):
    """Permission for inventory managers"""
    
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        # Allow admin users
        if IsAdminOrHasAdminPrivileges().has_permission(request, view):
            return True
        
        # Allow inventory managers
        return request.user.role == 'inventory'

class IsAnalyticsManager(BasePermission):
    """Permission for analytics managers"""
    
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        # Allow admin users
        if IsAdminOrHasAdminPrivileges().has_permission(request, view):
            return True
        
        # Allow analytics managers
        return request.user.role == 'analytics'

class IsQualityManager(BasePermission):
    """Permission for quality managers"""
    
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        # Allow admin users
        if IsAdminOrHasAdminPrivileges().has_permission(request, view):
            return True
        
        # Allow quality managers
        return request.user.role == 'quality'