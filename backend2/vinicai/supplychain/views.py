from rest_framework import viewsets, generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import DistributionCenter, DeliveryRoute, Shipment, SupplierPerformance
from .serializers import (
    DistributionCenterSerializer,
    DeliveryRouteSerializer,
    ShipmentSerializer,
    SupplierPerformanceSerializer
)
from users.permissions import IsAdmin, IsInventoryManager
from integration import optimize_route

class DistributionCenterViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = DistributionCenter.objects.all()
    serializer_class = DistributionCenterSerializer

class DeliveryRouteViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = DeliveryRoute.objects.all()
    serializer_class = DeliveryRouteSerializer
    filterset_fields = ['status', 'origin', 'temperature_control']

class ShipmentViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = Shipment.objects.all()
    serializer_class = ShipmentSerializer
    filterset_fields = ['route', 'product']
    search_fields = ['tracking_number']

class SupplierPerformanceViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = SupplierPerformance.objects.all()
    serializer_class = SupplierPerformanceSerializer
    filterset_fields = ['supplier', 'on_time']

class RouteOptimizerView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    
    def post(self, request):
        origin_id = request.data.get('origin')
        destinations = request.data.get('destinations', [])
        constraints = request.data.get('constraints', {})
        
        if not origin_id or not destinations:
            return Response(
                {"error": "Origin and destinations are required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            optimized_route = optimize_route(origin_id, destinations, constraints)
            return Response(optimized_route)
        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )