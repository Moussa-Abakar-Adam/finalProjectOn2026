# inventory/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'suppliers', views.SupplierViewSet)
router.register(r'raw-material-types', views.RawMaterialTypeViewSet)
router.register(r'raw-materials', views.RawMaterialViewSet)
router.register(r'wine-products', views.WineProductViewSet)
router.register(r'stock-alerts', views.StockAlertViewSet)
router.register(r'inventory-transactions', views.InventoryTransactionViewSet)
router.register(r'orders', views.OrderViewSet)
router.register(r'supplier-deliveries', views.SupplierDeliveryViewSet)
router.register(r'distribution-routes', views.DistributionRouteViewSet)
router.register(r'locations', views.LocationViewSet)
router.register(r'vehicles', views.VehicleViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('aging/', include('inventory.aging_urls')),
    path('dashboard/', views.InventoryDashboardAPI.as_view(), name='inventory-dashboard'),
    path('production-recommendations/', views.ProductionRecommendationAPI.as_view(), name='production-recommendations'),
    path('run-daily-analysis/', views.RunDailyAnalysis.as_view(), name='run-daily-analysis'),
    path('logistics-dashboard/', views.LogisticsDashboard.as_view(), name='logistics-dashboard'),
    path('optimize-routes/', views.optimize_routes, name='optimize-routes'),
    path('train-route-models/', views.train_route_models, name='train-route-models'),
    # Add the harvest endpoints here instead
    path('harvest-suppliers/', views.HarvestSuppliersAPI.as_view(), name='harvest-suppliers'),
    path('harvest-materials/', views.HarvestRawMaterialsAPI.as_view(), name='harvest-materials'),
    path('current-user/', views.current_user, name='current-user'),
    path('market-trends/', views.market_trends_analysis, name='market_trends'),
    path('financial-reports/', views.financial_operational_reports, name='financial_reports'),
    path('strategic-insights/', views.strategic_planning_insights, name='strategic_insights'),
]