from django.urls import path
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'aging-processes', views.AgingProcessViewSet)
router.register(r'aging-readings', views.AgingReadingViewSet)
router.register(r'quality-tests', views.QualityTestViewSet)
router.register(r'compliance-checks', views.ComplianceCheckViewSet)

urlpatterns = router.urls