from django.urls import path
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'sales-records', views.SalesRecordViewSet)
router.register(r'sales-forecasts', views.SalesForecastViewSet)  
router.register(r'market-trends', views.MarketTrendViewSet)      

urlpatterns = router.urls