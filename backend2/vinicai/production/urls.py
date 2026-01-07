# production/urls.py
from django.urls import path
from rest_framework.routers import DefaultRouter
from . import views
from .health_check import health_check

router = DefaultRouter()
router.register(r'vineyards', views.VineyardViewSet, basename='vineyard')
router.register(r'harvests', views.HarvestViewSet, basename='harvest')
router.register(r'harvest-schedules', views.HarvestScheduleViewSet, basename='harvestschedule')
router.register(r'fermentation-batches', views.FermentationBatchViewSet, basename='fermentationbatch')
router.register(r'fermentation-readings', views.FermentationReadingViewSet, basename='fermentationreading')

urlpatterns = router.urls + [
    path('health/', health_check, name='health_check'),
    path('insights/', views.production_insights, name='production_insights'),
    path('anomalies/', views.FermentationReadingViewSet.as_view({'get': 'recent_anomalies'}), name='anomalies'),
    path('production-insights/', views.production_insights, name='production_insights'),
    path('harvest-recommendations/', views.HarvestViewSet.as_view({'get': 'harvest_recommendations'}), name='harvest_recommendations'),
    path('fermentation-batches/<int:pk>/insights/', views.FermentationBatchViewSet.as_view({'get': 'batch_insights'}), name='batch_insights'),
    path('fermentation-batches/<int:pk>/real-time-monitoring/', views.FermentationBatchViewSet.as_view({'get': 'real_time_monitoring'}), name='real-time-monitoring'),
    path('fermentation-readings/recent-anomalies/', views.FermentationReadingViewSet.as_view({'get': 'recent_anomalies'}), name='recent_anomalies'),
    path('quality-trends/', views.HarvestViewSet.as_view({'get': 'quality_trends'}), name='harvest_quality_trends'),
    path('fermentation-report/', views.FermentationReportAPI.as_view(), name='fermentation-report'),
    path('fermentation-batches/<int:pk>/create-wine-product/', 
         views.FermentationBatchViewSet.as_view({'post': 'create_wine_product'}), 
         name='create-wine-product'),
    path('vineyard-performance/', views.VineyardViewSet.as_view({'get': 'performance_metrics'}), name='vineyard-performance'),

]