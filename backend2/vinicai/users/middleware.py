from django.shortcuts import redirect
from django.urls import reverse

class RoleRedirectMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
        
    def __call__(self, request):
        response = self.get_response(request)
        
        # Redirect after login
        if (request.user.is_authenticated and 
            request.path == reverse('login') and 
            request.method == 'POST'):
            
            if request.user.role == 'admin':
                return redirect('/admin-dashboard/')
            elif request.user.role == 'production':
                return redirect('/production-dashboard/')
            elif request.user.role == 'inventory':
                return redirect('/inventory-dashboard/')
            elif request.user.role == 'analytics':
                return redirect('/analytics-dashboard/')
            elif request.user.role == 'customer':
                return redirect('/customer-dashboard/')
            else:
                return redirect('/dashboard/')
                
        return response
class CorsFixMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
        
    def __call__(self, request):
        response = self.get_response(request)
        if request.method == "OPTIONS":
            response["Access-Control-Allow-Origin"] = request.headers.get("Origin", "*")
            response["Access-Control-Allow-Credentials"] = "true"
            response["Access-Control-Allow-Headers"] = "authorization, content-type"
            response["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            response["Access-Control-Max-Age"] = "86400"  # 24 hours
        return response
