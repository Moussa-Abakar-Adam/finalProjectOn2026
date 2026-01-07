from rest_framework.permissions import IsAuthenticated
from rest_framework import viewsets, generics, status
from rest_framework.response import Response
from .models import ReportTemplate, GeneratedReport, DashboardConfig, KPI
from .serializers import (
    ReportTemplateSerializer,
    GeneratedReportSerializer,
    DashboardConfigSerializer,
    KPISerializer
)
from .report_generators import generate_production_report, generate_financial_report
from django.http import FileResponse
from django.utils import timezone
from users.permissions import IsAdmin, IsAnalyticsManager
from rest_framework.permissions import IsAuthenticated

class ReportTemplateViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsAnalyticsManager]
    queryset = ReportTemplate.objects.all()
    serializer_class = ReportTemplateSerializer
    filterset_fields = ['report_type']

class GeneratedReportViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsAnalyticsManager]
    queryset = GeneratedReport.objects.all()
    serializer_class = GeneratedReportSerializer
    filterset_fields = ['template', 'is_scheduled']

class DashboardConfigViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = DashboardConfigSerializer
    
    # Add this queryset attribute
    queryset = DashboardConfig.objects.all()
    
    def get_queryset(self):
        # Filter by current user
        return self.queryset.filter(user=self.request.user)
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
        
        
class KPIViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsAnalyticsManager]
    queryset = KPI.objects.filter(is_active=True)
    serializer_class = KPISerializer
    filterset_fields = ['category']

class GenerateReportView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated, IsAdmin | IsAnalyticsManager]
    
    def post(self, request, report_type):
        period_start = request.data.get('period_start', timezone.now().replace(day=1).date())
        period_end = request.data.get('period_end', timezone.now().date())
        
        try:
            if report_type == 'production':
                pdf_file = generate_production_report(period_start, period_end)
            elif report_type == 'financial':
                pdf_file = generate_financial_report(period_start, period_end)
            else:
                return Response(
                    {"error": "Unsupported report type"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # For demo: return as downloadable response
            return FileResponse(pdf_file, filename=f"{report_type}_report_{period_start}_{period_end}.pdf")
        
        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )