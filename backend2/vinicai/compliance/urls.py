from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    RegulatoryFrameworkViewSet, ComplianceRequirementViewSet,
    ComplianceCheckViewSet, ComplianceViolationViewSet,
    ComplianceDocumentViewSet, ComplianceAlertViewSet,
    ComplianceMetricViewSet, ComplianceDashboardViewSet
)

router = DefaultRouter()
router.register(r'frameworks', RegulatoryFrameworkViewSet)
router.register(r'requirements', ComplianceRequirementViewSet)
router.register(r'checks', ComplianceCheckViewSet)
router.register(r'violations', ComplianceViolationViewSet)
router.register(r'documents', ComplianceDocumentViewSet)
router.register(r'alerts', ComplianceAlertViewSet)
router.register(r'metrics', ComplianceMetricViewSet)
router.register(r'dashboard', ComplianceDashboardViewSet, basename='compliance-dashboard')

urlpatterns = [
    path('', include(router.urls)),
]