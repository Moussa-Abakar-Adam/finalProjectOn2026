from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .aging_views import WineAgingViewSet, AgingAnomalyViewSet

router = DefaultRouter()
router.register(r'aging-batches', WineAgingViewSet, basename='aging-batch')
router.register(r'anomalies', AgingAnomalyViewSet, basename='aging-anomaly')

urlpatterns = [
    path('', include(router.urls)),
]