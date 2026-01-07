from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import AgingProcess, AgingReading, QualityTest, ComplianceCheck
from .serializers import (
    AgingProcessSerializer,
    AgingReadingSerializer,
    QualityTestSerializer,
    ComplianceCheckSerializer
)
from users.permissions import IsAdmin, IsProductionManager

class AgingProcessViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    queryset = AgingProcess.objects.all()
    serializer_class = AgingProcessSerializer

class AgingReadingViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    queryset = AgingReading.objects.all()
    serializer_class = AgingReadingSerializer

class QualityTestViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    queryset = QualityTest.objects.all()
    serializer_class = QualityTestSerializer
    filterset_fields = ['batch', 'test_type', 'passed']

class ComplianceCheckViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    queryset = ComplianceCheck.objects.all()
    serializer_class = ComplianceCheckSerializer
    filterset_fields = ['batch', 'check_type', 'passed', 'regulation_standard']