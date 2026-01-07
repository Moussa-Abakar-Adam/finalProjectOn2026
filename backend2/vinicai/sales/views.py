from rest_framework import viewsets, generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import SalesRecord, SalesForecast, MarketTrend
from .serializers import (
    SalesRecordSerializer,
    SalesForecastSerializer,
    MarketTrendSerializer
)
from users.permissions import IsAdmin, IsAnalyticsManager
from integration import generate_sales_forecast, analyze_market_trends
from datetime import date, timedelta

class SalesRecordViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsAnalyticsManager]
    queryset = SalesRecord.objects.all()
    serializer_class = SalesRecordSerializer
    filterset_fields = ['product', 'channel', 'region', 'promotion']

# Renamed from SalesForecastView to SalesForecastViewSet
class SalesForecastViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsAnalyticsManager]
    queryset = SalesForecast.objects.all()
    serializer_class = SalesForecastSerializer
    
    def create(self, request, *args, **kwargs):
        product_id = request.data.get('product')
        period = request.data.get('period', 'monthly')
        
        # Generate forecast
        forecast = generate_sales_forecast(product_id, period)
        
        # Save to database
        serializer = self.get_serializer(data=forecast)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        
        return Response(serializer.data, status=status.HTTP_201_CREATED)

# Renamed from MarketTrendView to MarketTrendViewSet
class MarketTrendViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsAnalyticsManager]
    queryset = MarketTrend.objects.all()
    serializer_class = MarketTrendSerializer
    
    def create(self, request, *args, **kwargs):
        # Generate new market insights
        trends = analyze_market_trends()
        
        # Save to database
        saved_trends = []
        for trend in trends:
            serializer = self.get_serializer(data=trend)
            if serializer.is_valid():
                instance = serializer.save()
                saved_trends.append(serializer.data)
        
        return Response(saved_trends, status=status.HTTP_201_CREATED)