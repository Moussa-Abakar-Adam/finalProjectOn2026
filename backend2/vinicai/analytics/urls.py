from django.urls import path
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'report-templates', views.ReportTemplateViewSet)
router.register(r'generated-reports', views.GeneratedReportViewSet)
router.register(r'dashboard-configs', views.DashboardConfigViewSet)
router.register(r'kpis', views.KPIViewSet)

urlpatterns = [
    path('generate-report/<str:report_type>/', views.GenerateReportView.as_view(), name='generate-report'),
] + router.urls