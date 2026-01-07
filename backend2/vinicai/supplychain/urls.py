from django.urls import path
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'distribution-centers', views.DistributionCenterViewSet)
router.register(r'delivery-routes', views.DeliveryRouteViewSet)
router.register(r'shipments', views.ShipmentViewSet)
router.register(r'supplier-performances', views.SupplierPerformanceViewSet)

urlpatterns = [
    path('optimize-route/', views.RouteOptimizerView.as_view(), name='optimize-route'),
] + router.urls