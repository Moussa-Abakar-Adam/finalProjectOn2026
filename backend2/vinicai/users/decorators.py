from rest_framework.exceptions import PermissionDenied
from .permissions import IsAdmin, IsProductionManager, IsInventoryManager, IsAnalyticsManager

def admin_required(view_func):
    def wrapped_view(request, *args, **kwargs):
        if not IsAdmin().has_permission(request, None):
            raise PermissionDenied("Admin access required")
        return view_func(request, *args, **kwargs)
    return wrapped_view

def production_manager_required(view_func):
    def wrapped_view(request, *args, **kwargs):
        if not IsProductionManager().has_permission(request, None):
            raise PermissionDenied("Production manager access required")
        return view_func(request, *args, **kwargs)
    return wrapped_view

def inventory_manager_required(view_func):
    def wrapped_view(request, *args, **kwargs):
        if not IsInventoryManager().has_permission(request, None):
            raise PermissionDenied("Inventory manager access required")
        return view_func(request, *args, **kwargs)
    return wrapped_view

def analytics_manager_required(view_func):
    def wrapped_view(request, *args, **kwargs):
        if not IsAnalyticsManager().has_permission(request, None):
            raise PermissionDenied("Analytics manager access required")
        return view_func(request, *args, **kwargs)
    return wrapped_view