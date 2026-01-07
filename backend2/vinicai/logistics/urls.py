from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import DriverViewSet, VehicleViewSet, ShipmentViewSet, SupplierDeliveryViewSet

router = DefaultRouter()
router.register(r'drivers', DriverViewSet)
router.register(r'vehicles', VehicleViewSet)
router.register(r'shipments', ShipmentViewSet)
router.register(r'supplier-deliveries', SupplierDeliveryViewSet)

urlpatterns = [
    path('', include(router.urls)),
]