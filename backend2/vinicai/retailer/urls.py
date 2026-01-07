from django.urls import path
from . import views

urlpatterns = [
    path('dashboard/', views.dashboard_overview, name='retailer-dashboard'),
    path('catalog/', views.wine_catalog, name='retailer-catalog'),
    path('orders/', views.orders, name='retailer-orders'),
    path('orders/<int:order_id>/update_status/', views.update_order_status, name='update-order-status'),
]