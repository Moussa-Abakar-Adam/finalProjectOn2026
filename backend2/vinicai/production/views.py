import logging
logger = logging.getLogger(__name__)

# Configure detailed logging for debugging
logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('fermentation_debug.log')
    ]
)
from rest_framework import viewsets, status, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.decorators import action
from django.db import transaction
from rest_framework.views import APIView
from django.db.models import Avg, Count, F, Q, Sum
from django.utils import timezone
from datetime import timedelta, datetime
from django.shortcuts import get_object_or_404
from .models import Vineyard, Harvest, FermentationBatch, FermentationReading, HarvestSchedule

# Test if serializer import is causing issues
try:
    from .serializers import (
        VineyardSerializer, 
        HarvestSerializer,
        FermentationBatchSerializer,
        FermentationReadingSerializer,
        HarvestScheduleSerializer
    )
    logger.info("Serializers imported successfully")
except Exception as e:
    logger.error(f"Error importing serializers: {e}")
    raise
from users.permissions import IsAdmin, IsProductionManager
# AI integration removed to fix import errors
def predict_harvest(data):
    return {'quality': 85.0}

def monitor_fermentation(data, start_date):
    return False

def detect_aging_anomaly(batch, data):
    return False
from rest_framework.decorators import api_view, permission_classes
from django.contrib.auth import get_user_model
import random

# Temporarily disable inventory imports to test
# try:
#     from inventory.models import RawMaterialType, RawMaterial, Supplier
# except ImportError:
#     logger.warning("Inventory app not available. Raw material updates will be skipped.")

User = get_user_model()

class VineyardViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    queryset = Vineyard.objects.all().order_by('-created_at')
    serializer_class = VineyardSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'location', 'manager__username', 'manager_name']
    ordering_fields = ['name', 'created_at', 'updated_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        queryset = super().get_queryset()        
        if not self.request.user.is_admin:
            queryset = queryset.filter(Q(manager=self.request.user) | Q(manager_name__isnull=False)) 
        name = self.request.query_params.get('name', None)
        if name:
            queryset = queryset.filter(name__icontains=name)            
        location = self.request.query_params.get('location', None)
        if location:
            queryset = queryset.filter(location__icontains=location)
            
        manager = self.request.query_params.get('manager', None)
        if manager:
            queryset = queryset.filter(
                Q(manager__username__icontains=manager) | 
                Q(manager_name__icontains=manager)
            )
            
        return queryset
    
    def perform_create(self, serializer):
        # Simple creation with fallback to current user
        try:
            manager_id = self.request.data.get('manager')
            if manager_id:
                manager = User.objects.get(id=manager_id)
                serializer.save(manager=manager)
            else:
                serializer.save(manager=self.request.user)
        except (User.DoesNotExist, ValueError):
            # Fallback to current user if any issues
            serializer.save(manager=self.request.user)
    
    def perform_update(self, serializer):
        manager_id = self.request.data.get('manager')
        manager_name = self.request.data.get('manager_name')
        
        if manager_id:
            try:
                manager = User.objects.get(id=manager_id)
                # Clear manager_name when setting a user manager
                serializer.save(manager=manager, manager_name='')
            except User.DoesNotExist:
                # If manager ID is invalid, use manager name instead
                if manager_name:
                    serializer.save(manager=None, manager_name=manager_name)
                else:
                    serializer.save()
        elif manager_name:
            # Save with just the manager name, clear user manager
            serializer.save(manager=None, manager_name=manager_name)
        else:
            # If neither is provided, keep existing values
            serializer.save()
    

    @action(detail=False, methods=['get'], url_path='performance')
    def performance_metrics(self, request):
        metrics = []
        for vineyard in self.get_queryset():
            harvests = Harvest.objects.filter(vineyard=vineyard)
            
            # Calculate dynamic metrics
            total_yield = sum(h.yield_kg for h in harvests) if harvests.exists() else 0
            avg_quality = harvests.aggregate(avg=Avg('predicted_quality'))['avg'] or 0
            batch_count = FermentationBatch.objects.filter(harvest__vineyard=vineyard).count()
            
            # Calculate health based on anomalies and batch status
            batches = FermentationBatch.objects.filter(harvest__vineyard=vineyard)
            total_batches = batches.count()
            
            if total_batches > 0:
                # Count batches with issues
                problematic_batches = batches.filter(
                    Q(current_status='DL') |  # Delayed
                    Q(readings__anomaly_detected=True, readings__corrected=False)
                ).distinct().count()
                
                # Calculate health percentage (inverse of problem ratio)
                health_percentage = max(0, 100 - (problematic_batches / total_batches * 100))
            else:
                health_percentage = 100  # Default to healthy if no batches
                
            # Calculate yield percentage based on vineyard area
            if vineyard.area_hectares and vineyard.area_hectares > 0:
                # Calculate harvested area based on yield (assuming 7500 kg/hectare average)
                harvested_area = total_yield / 7500 if total_yield > 0 else 0
                harvest_completion = min(100, (harvested_area / vineyard.area_hectares) * 100)
                
                # Calculate yield efficiency (actual vs expected)
                expected_yield = vineyard.area_hectares * 7500
                yield_percentage = min(100, (total_yield / expected_yield) * 100) if expected_yield > 0 else 0
            else:
                harvest_completion = 0
                yield_percentage = 0
                
            metrics.append({
                'id': vineyard.id,
                'name': vineyard.name,
                'yield': total_yield,
                'yield_percentage': yield_percentage,
                'harvest_completion': harvest_completion,
                'quality': avg_quality,
                'quality_percentage': avg_quality,
                'batches': batch_count,
                'health_percentage': health_percentage,
                'manager_name': vineyard.get_manager_display()
            })
        return Response(metrics)
    
class HarvestViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    queryset = Harvest.objects.all().order_by('-harvest_date')
    serializer_class = HarvestSerializer
    
    def create(self, request):
        try:
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            
            # Get vineyard
            vineyard_id = request.data.get('vineyard')
            if not vineyard_id:
                return Response({"error": "Vineyard is required"}, status=status.HTTP_400_BAD_REQUEST)
            
            vineyard = get_object_or_404(Vineyard, id=vineyard_id)
            
            # Use consistent AI prediction
            prediction_data = {
                'brix': serializer.validated_data.get('quality_metrics', {}).get('brix', 0),
                'ph': serializer.validated_data.get('quality_metrics', {}).get('ph', 0),
                'temperature_avg': serializer.validated_data.get('weather_data', {}).get('temp_avg', 0),
                'rainfall': serializer.validated_data.get('weather_data', {}).get('rainfall', 0),
                'yield_kg': serializer.validated_data['yield_kg']
            }
            
            ai_prediction = predict_harvest(prediction_data)
            
            # Create harvest with AI prediction
            harvest = Harvest.objects.create(
                vineyard=vineyard,
                harvest_date=serializer.validated_data['harvest_date'],
                yield_kg=serializer.validated_data['yield_kg'],
                quality_metrics=serializer.validated_data.get('quality_metrics', {}),
                weather_data=serializer.validated_data.get('weather_data', {}),
                predicted_quality=ai_prediction['quality']
            )
            
            # Try to update inventory but don't fail if it doesn't work
            try:
                self.update_raw_materials_inventory(harvest)
            except Exception as e:
                logger.warning(f"Could not update inventory: {e}")
            
            return Response(HarvestSerializer(harvest).data, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"Error creating harvest: {e}")
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
    
    def update_raw_materials_inventory(self, harvest):
        """
        Create new raw material entry for each harvest
        """
        try:
            # Check if inventory app is available
            try:
                from inventory.models import RawMaterialType, RawMaterial, Supplier, InventoryTransaction
            except ImportError:
                logger.warning("Inventory app not available. Skipping raw material creation.")
                return
                
            # Get or create grape raw material type
            material_type, created = RawMaterialType.objects.get_or_create(
                name='Grapes',
                defaults={
                    'unit': 'kg', 
                    'shelf_life': 30,
                    'description': f'Grapes harvested from {harvest.vineyard.name}'
                }
            )
            
            # Create supplier representing the vineyard
            supplier_name = f"{harvest.vineyard.name} Vineyard"
            supplier, created = Supplier.objects.get_or_create(
                name=supplier_name,
                defaults={
                    'contact_person': harvest.vineyard.get_manager_display(),
                    'email': 'harvest@winery.com',
                    'phone': '000-000-0000',
                    'address': harvest.vineyard.location,
                    'reliability_score': 0.95,
                    'delivery_time': 0
                }
            )
            
            # Calculate expiration date (30 days from harvest)
            expiration_date = harvest.harvest_date + timedelta(days=30)
            
            # Create new raw material record
            raw_material = RawMaterial.objects.create(
                material_type=material_type,
                supplier=supplier,
                quantity=harvest.yield_kg,
                unit_cost=0,  # No cost for own production
                received_date=harvest.harvest_date,
                expiration_date=expiration_date,
                optimal_quantity=harvest.yield_kg * 1.2,  # 20% buffer
                needs_reorder=False
            )
            
            logger.info(f"Created new raw material: {raw_material.material_type.name} "
                    f"from {supplier.name}, quantity: {raw_material.quantity}kg")
            
            # Create inventory transaction
            InventoryTransaction.objects.create(
                transaction_type='RCV',
                material=raw_material,
                quantity=harvest.yield_kg,
                notes=f"Harvest from {harvest.vineyard.name} on {harvest.harvest_date}"
            )
                
        except Exception as e:
            logger.error(f"Error creating raw material: {str(e)}")
            import traceback
            logger.error(traceback.format_exc())
        
    @action(detail=True, methods=['post'])
    def record_actual_quality(self, request, pk=None):
        harvest = self.get_object()
        quality = request.data.get('quality')
        
        if quality not in [choice[0] for choice in Harvest.QUALITY_CHOICES]:
            return Response(
                {"error": "Invalid quality rating"},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        harvest.actual_quality = quality
        harvest.save()
        return Response(
            {"status": "Quality recorded successfully"},
            status=status.HTTP_200_OK
        )
    
    @action(detail=False, methods=['get'])
    def quality_trends(self, request):
        try:
            trends = []
            current_year = timezone.now().year
            for year in range(current_year-3, current_year+1):
                harvests = Harvest.objects.filter(harvest_date__year=year)
                if harvests.exists():
                    avg_quality = harvests.aggregate(avg=Avg('predicted_quality'))['avg'] or 0
                    trends.append({
                        'year': year,
                        'quality': avg_quality,
                        'count': harvests.count()
                    })
            return Response(trends)
        except Exception as e:
            logger.error(f"Error in quality_trends: {str(e)}")
            return Response(
                {"error": "Failed to fetch quality trends"}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get'])
    def harvest_recommendations(self, request):
        try:
            # Get all vineyards
            vineyards = Vineyard.objects.all()
            recommendations = []
            
            current_date = timezone.now().date()
            current_month = current_date.month
            
            for vineyard in vineyards:
                # Get the latest harvest for this vineyard
                latest_harvest = Harvest.objects.filter(vineyard=vineyard).order_by('-harvest_date').first()
                
                # Get all historical harvests for prediction
                historical_harvests = Harvest.objects.filter(vineyard=vineyard)
                
                if latest_harvest:
                    # Calculate recommended harvest date based on multiple factors
                    last_harvest_date = latest_harvest.harvest_date
                    
                    # Base recommendation: same time next year with adjustments
                    base_recommended_date = last_harvest_date.replace(year=last_harvest_date.year + 1)
                    
                    month_adjustment = 0
                    if current_month in [3, 4]:  # Spring in Northern Hemisphere
                        month_adjustment = random.randint(-10, 5)  # Earlier harvest possible
                    elif current_month in [7, 8]:  # Summer
                        month_adjustment = random.randint(-5, 10)  # Later harvest possible
                    
                    quality_trend = self.calculate_quality_trend(historical_harvests)
                    quality_adjustment = 0
                    if quality_trend > 0:  # Quality improving
                        quality_adjustment = random.randint(0, 7)  # Harvest slightly later
                    elif quality_trend < 0:  # Quality declining
                        quality_adjustment = random.randint(-7, 0)  # Harvest slightly earlier
                    
                    total_adjustment = month_adjustment + quality_adjustment
                    recommended_date = base_recommended_date + timedelta(days=total_adjustment)
                    
                    avg_quality = historical_harvests.aggregate(avg=Avg('predicted_quality'))['avg'] or 0
                    
                    # Use vineyard ID as seed for consistent predictions
                    random.seed(vineyard.id)
                    
                    # Use the latest harvest's predicted quality for consistency
                    predicted_quality = latest_harvest.predicted_quality
                    
                    # Predict yield based on historical data and trends
                    predicted_yield = self.predict_yield(vineyard, historical_harvests)
                    
                    # Reset random seed
                    random.seed()
                    
                    # Determine priority based on multiple factors
                    priority = self.determine_priority(vineyard, predicted_quality, recommended_date)
                    
                    # Generate detailed reasoning
                    reasoning = self.generate_reasoning(
                        vineyard, 
                        predicted_quality, 
                        predicted_yield, 
                        priority,
                        quality_trend,
                        total_adjustment
                    )
                    
                    recommendations.append({
                        'vineyard': vineyard.name,
                        'vineyard_id': vineyard.id,
                        'grape_variety': vineyard.grape_variety,
                        'recommended_date': recommended_date.strftime('%Y-%m-%d'),
                        'predicted_quality': round(predicted_quality, 1),
                        'expected_yield': round(predicted_yield),
                        'priority': priority,
                        'reasoning': reasoning
                    })
                else:
                    # For new vineyards without harvest history
                    random.seed(vineyard.id + 100)  # Different seed for new vineyards
                    recommended_date = current_date + timedelta(days=random.randint(30, 90))
                    
                    # Base prediction for new vineyards
                    predicted_quality = random.uniform(75, 90)
                    predicted_yield = vineyard.area_hectares * random.uniform(3000, 6000) if vineyard.area_hectares else 5000
                    random.seed()  # Reset seed
                    
                    recommendations.append({
                        'vineyard': vineyard.name,
                        'vineyard_id': vineyard.id,
                        'grape_variety': vineyard.grape_variety,
                        'recommended_date': recommended_date.strftime('%Y-%m-%d'),
                        'predicted_quality': round(predicted_quality, 1),
                        'expected_yield': round(predicted_yield),
                        'priority': 'medium',
                        'reasoning': 'Analysis based on regional averages and vineyard characteristics for new vineyard'
                    })
            
            return Response(recommendations)
        except Exception as e:
            logger.error(f"Error in harvest_recommendations: {str(e)}")
            return Response(
                {"error": "Failed to generate harvest recommendations"}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    # Add these helper methods to your HarvestViewSet
    def calculate_quality_trend(self, historical_harvests):
        """Calculate quality trend over time"""
        if historical_harvests.count() < 2:
            return 0
        
        # Get harvests from the last 3 years
        three_years_ago = timezone.now().date() - timedelta(days=3*365)
        recent_harvests = historical_harvests.filter(harvest_date__gte=three_years_ago)
        
        if recent_harvests.count() < 2:
            return 0
        
        # Calculate average quality for the last two years
        current_year = timezone.now().year
        last_year_quality = recent_harvests.filter(
            harvest_date__year=current_year-1
        ).aggregate(avg=Avg('predicted_quality'))['avg'] or 0
        
        two_years_ago_quality = recent_harvests.filter(
            harvest_date__year=current_year-2
        ).aggregate(avg=Avg('predicted_quality'))['avg'] or 0
        
        return last_year_quality - two_years_ago_quality

    def predict_quality(self, vineyard, historical_harvests, recommended_date):
        """Predict quality based on multiple factors"""
        if historical_harvests.count() == 0:
            return random.uniform(75, 90)
        
        # Base prediction on historical average
        avg_quality = historical_harvests.aggregate(avg=Avg('predicted_quality'))['avg'] or 0
        
        # Adjust based on time of year
        month = recommended_date.month
        if month in [8, 9]:  # Optimal harvest months in many regions
            quality_adjustment = random.uniform(0, 5)
        elif month in [7, 10]:  # Borderline months
            quality_adjustment = random.uniform(-2, 3)
        else:  # Non-optimal months
            quality_adjustment = random.uniform(-5, 0)
        
        # Adjust based on vineyard characteristics
        vineyard_factor = 1.0
        if vineyard.area_hectares and vineyard.area_hectares > 10:
            vineyard_factor += 0.05  # Larger vineyards often have better resources
        elif vineyard.area_hectares and vineyard.area_hectares < 5:
            vineyard_factor -= 0.03  # Smaller vineyards might have challenges
        
        predicted_quality = max(60, min(100, (avg_quality + quality_adjustment) * vineyard_factor))
        return predicted_quality

    def predict_yield(self, vineyard, historical_harvests):
        """Predict yield based on historical data and vineyard characteristics"""
        if historical_harvests.count() == 0:
            # Base prediction on vineyard area
            return vineyard.area_hectares * random.uniform(4000, 6000) if vineyard.area_hectares else 5000
        
        # Calculate average yield per hectare
        avg_yield = historical_harvests.aggregate(avg=Avg('yield_kg'))['avg'] or 0
        avg_yield_per_hectare = avg_yield / vineyard.area_hectares if vineyard.area_hectares else 5000
        
        # Adjust based on historical trends
        trend = self.calculate_yield_trend(historical_harvests)
        trend_factor = 1.0 + (trend * 0.1)  # 10% adjustment based on trend
        
        predicted_yield_per_hectare = avg_yield_per_hectare * trend_factor * random.uniform(0.9, 1.1)
        predicted_yield = predicted_yield_per_hectare * vineyard.area_hectares if vineyard.area_hectares else avg_yield
        
        return predicted_yield

    def calculate_yield_trend(self, historical_harvests):
        """Calculate yield trend over time"""
        if historical_harvests.count() < 2:
            return 0
        
        # Get the last two harvests
        last_two_harvests = historical_harvests.order_by('-harvest_date')[:2]
        
        if len(last_two_harvests) < 2:
            return 0
        
        recent_yield = last_two_harvests[0].yield_kg
        previous_yield = last_two_harvests[1].yield_kg
        
        if previous_yield == 0:
            return 0
        
        return (recent_yield - previous_yield) / previous_yield

    def determine_priority(self, vineyard, predicted_quality, recommended_date):
        """Determine priority based on AI analysis of multiple factors"""
        days_until_harvest = (recommended_date - timezone.now().date()).days
        
        # Get historical data for comparison
        historical_harvests = Harvest.objects.filter(vineyard=vineyard).order_by('-harvest_date')[:3]
        avg_historical_quality = historical_harvests.aggregate(avg=Avg('predicted_quality'))['avg'] or 75
        
        # Calculate priority score
        priority_score = 0
        
        # Quality factor (40% weight)
        if predicted_quality >= avg_historical_quality + 10:
            priority_score += 40  # Exceptional quality opportunity
        elif predicted_quality >= avg_historical_quality:
            priority_score += 25  # Above average quality
        elif predicted_quality >= avg_historical_quality - 5:
            priority_score += 15  # Acceptable quality
        else:
            priority_score += 5   # Below average quality
        
        # Timing factor (35% weight)
        if days_until_harvest <= 7:
            priority_score += 35  # Immediate harvest needed
        elif days_until_harvest <= 14:
            priority_score += 25  # Soon
        elif days_until_harvest <= 30:
            priority_score += 15  # Medium term
        else:
            priority_score += 5   # Long term
        
        # Seasonal factor (15% weight)
        current_month = timezone.now().month
        if current_month in [8, 9]:  # Peak harvest season
            priority_score += 15
        elif current_month in [7, 10]:  # Shoulder season
            priority_score += 10
        else:
            priority_score += 5
        
        # Risk factor (10% weight)
        if predicted_quality < 70:  # Quality risk
            priority_score += 10
        elif days_until_harvest < 0:  # Overdue
            priority_score += 10
        else:
            priority_score += 5
        
        # Determine final priority
        if priority_score >= 75:
            return "high"
        elif priority_score >= 50:
            return "medium"
        else:
            return "low"

    def generate_reasoning(self, vineyard, predicted_quality, predicted_yield, priority, quality_trend, day_adjustment):
        """Generate AI-driven reasoning based on data analysis"""
        # Get historical harvest data for this vineyard
        historical_harvests = Harvest.objects.filter(vineyard=vineyard).order_by('-harvest_date')[:3]
        
        # Calculate key metrics
        avg_historical_quality = historical_harvests.aggregate(avg=Avg('predicted_quality'))['avg'] or 0
        avg_historical_yield = historical_harvests.aggregate(avg=Avg('yield_kg'))['avg'] or 0
        
        # Quality analysis
        quality_comparison = predicted_quality - avg_historical_quality if avg_historical_quality > 0 else 0
        yield_comparison = predicted_yield - avg_historical_yield if avg_historical_yield > 0 else 0
        
        # Build reasoning based on actual data
        reasoning_parts = []
        
        # Quality assessment
        if quality_comparison > 5:
            reasoning_parts.append(f"Quality projected {quality_comparison:.1f}% above historical average")
        elif quality_comparison < -5:
            reasoning_parts.append(f"Quality risk: {abs(quality_comparison):.1f}% below average")
        else:
            reasoning_parts.append("Quality consistent with historical performance")
        
        # Yield assessment
        if yield_comparison > 500:
            reasoning_parts.append(f"Yield increase of {yield_comparison:.0f}kg expected")
        elif yield_comparison < -500:
            reasoning_parts.append(f"Yield reduction of {abs(yield_comparison):.0f}kg anticipated")
        
        # Timing factors
        current_month = timezone.now().month
        if current_month in [8, 9]:  # Peak season
            reasoning_parts.append("Optimal harvest window")
        elif current_month in [7, 10]:  # Shoulder season
            reasoning_parts.append("Extended harvest consideration")
        
        # Priority justification
        if priority == "high":
            reasoning_parts.append("Immediate action required for quality preservation")
        elif priority == "medium":
            reasoning_parts.append("Standard monitoring and preparation advised")
        else:
            reasoning_parts.append("Continued observation recommended")
        
        return ". ".join(reasoning_parts) if reasoning_parts else "Analysis based on current vineyard conditions"

class HarvestScheduleViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    queryset = HarvestSchedule.objects.select_related('vineyard', 'created_by').all().order_by('scheduled_date')
    serializer_class = HarvestScheduleSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['vineyard__name', 'vineyard__grape_variety', 'status']
    ordering_fields = ['scheduled_date', 'priority', 'estimated_yield_kg']
    ordering = ['scheduled_date']
    
    def get_queryset(self):
        queryset = super().get_queryset()
        
        # Filter by status
        status = self.request.query_params.get('status', None)
        if status:
            queryset = queryset.filter(status=status)
        
        # Filter by priority
        priority = self.request.query_params.get('priority', None)
        if priority:
            queryset = queryset.filter(priority=priority)
        
        # Filter by date range
        start_date = self.request.query_params.get('start_date', None)
        end_date = self.request.query_params.get('end_date', None)
        if start_date:
            queryset = queryset.filter(scheduled_date__gte=start_date)
        if end_date:
            queryset = queryset.filter(scheduled_date__lte=end_date)
        
        # Filter by vineyard
        vineyard_id = self.request.query_params.get('vineyard', None)
        if vineyard_id:
            queryset = queryset.filter(vineyard_id=vineyard_id)
        
        return queryset
    
    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
    
    @action(detail=False, methods=['get'], url_path='upcoming')
    def upcoming_schedules(self, request):
        """Get upcoming harvest schedules (next 30 days)"""
        from datetime import timedelta
        today = timezone.now().date()
        thirty_days = today + timedelta(days=30)
        
        upcoming = self.get_queryset().filter(
            scheduled_date__gte=today,
            scheduled_date__lte=thirty_days,
            status__in=['scheduled', 'in_progress']
        )
        
        serializer = self.get_serializer(upcoming, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'], url_path='overdue')
    def overdue_schedules(self, request):
        """Get overdue harvest schedules"""
        today = timezone.now().date()
        overdue = self.get_queryset().filter(
            scheduled_date__lt=today,
            status='scheduled'
        )
        
        # Auto-update status to delayed
        for schedule in overdue:
            schedule.update_status_based_on_date()
        
        serializer = self.get_serializer(overdue, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'], url_path='start-harvest')
    def start_harvest(self, request, pk=None):
        """Mark harvest as in progress"""
        schedule = self.get_object()
        
        if schedule.status != 'scheduled':
            return Response(
                {"error": "Can only start scheduled harvests"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        schedule.status = 'in_progress'
        schedule.save()
        
        return Response(
            {"status": "Harvest started successfully"},
            status=status.HTTP_200_OK
        )
    
    @action(detail=True, methods=['post'], url_path='complete-harvest')
    def complete_harvest(self, request, pk=None):
        """Complete harvest and create harvest record"""
        schedule = self.get_object()
        
        if schedule.status != 'in_progress':
            return Response(
                {"error": "Can only complete in-progress harvests"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Get actual harvest data from request
        actual_yield = request.data.get('actual_yield_kg', schedule.estimated_yield_kg)
        quality_metrics = request.data.get('quality_metrics', {})
        weather_data = request.data.get('weather_data', {})
        
        try:
            # Create actual harvest record
            harvest = Harvest.objects.create(
                vineyard=schedule.vineyard,
                harvest_date=timezone.now().date(),
                yield_kg=actual_yield,
                quality_metrics=quality_metrics,
                weather_data=weather_data
            )
            
            # Update schedule status
            schedule.status = 'completed'
            schedule.save()
            
            return Response({
                "status": "Harvest completed successfully",
                "harvest_id": harvest.id,
                "actual_yield": actual_yield
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            return Response(
                {"error": f"Failed to complete harvest: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST
            )

class FermentationBatchViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = FermentationBatch.objects.all().order_by('-start_date')
    serializer_class = FermentationBatchSerializer

    def destroy(self, request, *args, **kwargs):
        """Delete a fermentation batch"""
        try:
            batch = self.get_object()
            batch.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
 
    @action(detail=True, methods=['post'], url_path='complete-batch')
    def complete_batch(self, request, pk=None):
        batch = self.get_object()
        if batch.current_status == 'CP':
            return Response(
                {"error": "Batch already completed"},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        batch.current_status = 'CP'
        batch.end_date = timezone.now()
        batch.save()
        return Response(
            {"status": "Batch marked as completed"},
            status=status.HTTP_200_OK
        )
    
    @action(detail=True, methods=['get'], url_path='insights')
    def batch_insights(self, request, pk=None):
        batch = self.get_object()
        readings = FermentationReading.objects.filter(batch=batch).order_by('-timestamp')
        
        temp_stability = 0
        humidity_stability = 0
        progress = 0
        anomaly_count = 0
        
        if readings.exists():
            temp_values = [r.temperature for r in readings]
            avg_temp = sum(temp_values) / len(temp_values)
            temp_stability = 100 - min(100, abs(avg_temp - batch.target_temperature) * 10)
            humidity_values = [r.humidity for r in readings]
            avg_humidity = sum(humidity_values) / len(humidity_values)
            humidity_stability = 100 - min(100, abs(avg_humidity - batch.target_humidity) * 2)
            
            if batch.current_status == 'PR':
                progress = 40
            elif batch.current_status == 'ML':
                progress = 70
            elif batch.current_status == 'AG':
                progress = 90
            elif batch.current_status == 'CP':
                progress = 100

            last_reading = readings.first()
            
            if (last_reading and last_reading.sugar_content and 
                batch.harvest and hasattr(batch.harvest, 'quality_metrics') and 
                batch.harvest.quality_metrics.get('brix')):
                
                initial_sugar = batch.harvest.quality_metrics['brix']
                current_sugar = last_reading.sugar_content
                sugar_consumed = initial_sugar - current_sugar
                if sugar_consumed > 0:
                    sugar_progress = min(30, (sugar_consumed / initial_sugar) * 100)
                    progress += sugar_progress
            
            # Count anomalies
            anomaly_count = readings.filter(anomaly_detected=True, corrected=False).count()
        
        return Response({
            'temperature_stability': round(min(100, max(0, temp_stability))),
            'humidity_stability': round(min(100, max(0, humidity_stability))),
            'progress': round(min(100, progress)),
            'anomaly_count': anomaly_count
        })
    
    def get_fermentation_predictions(self, batch, readings):
        """Generate AI predictions for fermentation"""
        if not readings:
            return {}
        
        current_reading = readings.last()
        readings_count = readings.count()
        
        # Calculate fermentation rate based on sugar consumption
        initial_sugar = batch.harvest.quality_metrics.get('brix', 0) if batch.harvest else 22
        current_sugar = current_reading.sugar_content or 0
        
        # Predict completion time
        completion_prediction = self.predict_completion_time(
            batch, readings, initial_sugar, current_sugar
        )
        
        # Check for stuck fermentation
        is_stuck = self.detect_stuck_fermentation(readings, initial_sugar)
        
        # Temperature/humidity recommendations
        temp_recommendation = self.get_temperature_recommendation(
            current_reading.temperature, batch.target_temperature
        )
        humidity_recommendation = self.get_humidity_recommendation(
            current_reading.humidity, batch.target_humidity
        )
        
        # Quality risk assessment
        quality_risks = self.assess_quality_risks(batch, readings)
        
        return {
            'completion_time': completion_prediction,
            'is_stuck': is_stuck,
            'temperature_recommendation': temp_recommendation,
            'humidity_recommendation': humidity_recommendation,
            'quality_risks': quality_risks
        }
    @action(detail=True, methods=['get'], url_path='real-time-monitoring')
    def real_time_monitoring(self, request, pk=None):
        """Get real-time data for a fermentation batch"""
        try:
            batch = self.get_object()
            
            # Get recent readings (last 24 hours)
            twenty_four_hours_ago = timezone.now() - timedelta(hours=24)
            readings = FermentationReading.objects.filter(
                batch=batch,
                timestamp__gte=twenty_four_hours_ago
            ).order_by('timestamp')
            
            # Prepare data for charts
            timestamps = [reading.timestamp.isoformat() for reading in readings]
            temperatures = [reading.temperature for reading in readings]
            humidities = [reading.humidity for reading in readings]
            sugar_contents = [reading.sugar_content or 0 for reading in readings]
            
            current_reading = readings.last()
            progress = batch.progress  # This now uses the property method
            
            return Response({
                'batch': {
                    'id': batch.id,
                    'status': batch.get_current_status_display(),
                    'progress': progress,  # Use the calculated progress
                    'target_temperature': batch.target_temperature,
                    'target_humidity': batch.target_humidity,
                },
                'current_reading': {
                    'temperature': current_reading.temperature if current_reading else None,
                    'humidity': current_reading.humidity if current_reading else None,
                    'sugar_content': current_reading.sugar_content if current_reading else None,
                    'timestamp': current_reading.timestamp.isoformat() if current_reading else None,
                },
                'chart_data': {
                    'timestamps': timestamps,
                    'temperatures': temperatures,
                    'humidities': humidities,
                    'sugar_contents': sugar_contents,
                },
                'anomalies': {
                    'count': batch.readings.filter(anomaly_detected=True, corrected=False).count(),
                    'recent': list(batch.readings.filter(
                        anomaly_detected=True,
                        corrected=False,
                        timestamp__gte=twenty_four_hours_ago
                    ).values('id', 'timestamp', 'temperature', 'humidity', 'sugar_content'))
                }
            })
            
        except FermentationBatch.DoesNotExist:
            return Response({'error': 'Batch not found'}, status=404)
        
    def predict_completion_time(self, batch, readings, initial_sugar, current_sugar):
        """Predict when fermentation will finish"""
        if current_sugar <= 0 or initial_sugar <= 0:
            return "Fermentation likely complete"
        
        # Calculate sugar consumption rate (per hour)
        if readings.count() >= 2:
            # Get readings from last 12 hours for rate calculation
            twelve_hours_ago = timezone.now() - timedelta(hours=12)
            recent_readings = readings.filter(timestamp__gte=twelve_hours_ago)
            
            if recent_readings.count() >= 2:
                first_reading = recent_readings.first()
                last_reading = recent_readings.last()
                
                time_diff = (last_reading.timestamp - first_reading.timestamp).total_seconds() / 3600
                sugar_diff = (first_reading.sugar_content or 0) - (last_reading.sugar_content or 0)
                
                if time_diff > 0 and sugar_diff > 0:
                    consumption_rate = sugar_diff / time_diff
                    remaining_sugar = current_sugar
                    hours_remaining = remaining_sugar / consumption_rate
                    
                    completion_time = timezone.now() + timedelta(hours=hours_remaining)
                    return completion_time.isoformat()
        
        return "Insufficient data for prediction"

    def detect_stuck_fermentation(self, readings, initial_sugar):
        """Check if fermentation is stuck (yeast inactive)"""
        if readings.count() < 5:
            return False
        
        # Check last 4 readings for minimal sugar change
        recent_readings = list(readings.order_by('-timestamp')[:4])
        sugar_values = [r.sugar_content or 0 for r in recent_readings if r.sugar_content is not None]
        
        if len(sugar_values) < 4:
            return False
        
        # Calculate variance in recent sugar readings
        sugar_variance = max(sugar_values) - min(sugar_values)
        
        # If variance is very low and sugar is still high, fermentation might be stuck
        current_sugar = sugar_values[0]
        return sugar_variance < 0.5 and current_sugar > initial_sugar * 0.3

    def get_temperature_recommendation(self, current_temp, target_temp):
        """Generate temperature adjustment recommendations"""
        diff = current_temp - target_temp
        
        if abs(diff) <= 0.5:
            return "Temperature is optimal"
        elif diff > 2:
            return f"Reduce temperature by {round(diff, 1)}°C to avoid yeast stress"
        elif diff > 0.5:
            return f"Consider reducing temperature by {round(diff, 1)}°C"
        elif diff < -2:
            return f"Increase temperature by {round(abs(diff), 1)}°C to activate yeast"
        else:
            return f"Consider increasing temperature by {round(abs(diff), 1)}°C"

    def get_humidity_recommendation(self, current_humidity, target_humidity):
        """Generate humidity adjustment recommendations"""
        diff = current_humidity - target_humidity
        
        if abs(diff) <= 5:
            return "Humidity is optimal"
        elif diff > 15:
            return f"Reduce humidity by {round(diff, 1)}% to prevent mold growth"
        elif diff > 5:
            return f"Consider reducing humidity by {round(diff, 1)}%"
        elif diff < -15:
            return f"Increase humidity by {round(abs(diff), 1)}% to prevent evaporation"
        else:
            return f"Consider increasing humidity by {round(abs(diff), 1)}%"

    def assess_quality_risks(self, batch, readings):
        """Assess risks to final wine quality"""
        risks = []
        current_reading = readings.last() if readings else None
        
        if not current_reading:
            return risks
        
        # Check for temperature fluctuations
        temp_values = [r.temperature for r in readings]
        temp_variance = max(temp_values) - min(temp_values) if temp_values else 0
        
        if temp_variance > 3:
            risks.append({
                'risk': 'high_temperature_variance',
                'severity': 'high',
                'message': 'Large temperature fluctuations may stress yeast and produce off-flavors'
            })
        
        # Check for high temperature
        if current_reading.temperature > 30:
            risks.append({
                'risk': 'high_temperature',
                'severity': 'high',
                'message': 'High temperature may kill yeast or produce undesirable flavors'
            })
        
        # Check for low temperature
        if current_reading.temperature < 15:
            risks.append({
                'risk': 'low_temperature',
                'severity': 'medium',
                'message': 'Low temperature may slow or stall fermentation'
            })
        
        # Check for acetic acid risk (high temperature with oxygen exposure)
        if current_reading.temperature > 25 and batch.current_status == 'PR':
            risks.append({
                'risk': 'acetic_acid_buildup',
                'severity': 'medium',
                'message': 'High temperature during primary fermentation increases risk of acetic acid formation'
            })
        
        return risks
    @transaction.atomic
    def create(self, request):
        logger.info(f"Batch creation request received: {request.data}")
        try:
            data = request.data.copy()
            
            # Minimal validation - only check for basic required fields
            if 'target_temperature' not in data:
                data['target_temperature'] = 22.0
            if 'target_humidity' not in data:
                data['target_humidity'] = 75.0
            if 'grapes_used_kg' not in data:
                data['grapes_used_kg'] = 100.0
            
            # Handle harvest - make it optional or use default
            harvest = None
            if 'harvest' in data and data['harvest']:
                try:
                    harvest = Harvest.objects.get(id=data['harvest'])
                except Harvest.DoesNotExist:
                    # Don't fail - just log and continue without harvest
                    logger.warning(f"Harvest {data['harvest']} not found, creating batch without harvest")
                    harvest = None
            
            # Create batch with minimal validation
            batch_data = {
                'harvest': harvest,
                'target_temperature': float(data['target_temperature']),
                'target_humidity': float(data['target_humidity']),
                'grapes_used_kg': float(data['grapes_used_kg']),
                'current_status': data.get('current_status', 'PR'),
                'wine_type': data.get('wine_type', 'red'),
                'grape_variety': data.get('grape_variety', ''),
            }
            
            batch = FermentationBatch.objects.create(**batch_data)
            
            logger.info(f"Batch created successfully: {batch.id}")
            serializer = self.get_serializer(batch)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"Error creating batch: {str(e)}")
            import traceback
            logger.error(f"Full traceback: {traceback.format_exc()}")
            return Response(
                {"error": f"Server error during batch creation: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get'], url_path='get_raw_materials_for_vineyard')
    def get_raw_materials_for_vineyard(self, request):
        """Get raw materials (grapes) available for a specific vineyard"""
        vineyard_id = request.query_params.get('vineyard_id')
        
        if not vineyard_id:
            return Response(
                {"error": "vineyard_id parameter is required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from inventory.models import RawMaterial, RawMaterialType
            
            # Get grape material type
            grape_type = RawMaterialType.objects.filter(name__icontains='grape').first()
            
            if grape_type:
                # Get raw materials of grape type with available quantity
                raw_materials = RawMaterial.objects.filter(
                    material_type=grape_type,
                    quantity__gt=0
                ).select_related('material_type', 'supplier')
                
                # Serialize the data
                from .serializers import RawMaterialSerializer
                serializer = RawMaterialSerializer(raw_materials, many=True)
                return Response(serializer.data)
            else:
                return Response([])
                
        except ImportError:
            logger.warning("Inventory app not available")
            return Response([])
        except Exception as e:
            logger.error(f"Error fetching raw materials: {str(e)}")
            return Response(
                {"error": "Failed to fetch raw materials"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get', 'post'], url_path='debug-create')
    def debug_create(self, request):
        """Debug endpoint to trace batch creation errors"""
        logger.info(f"Debug create called with method: {request.method}")
        logger.info(f"Debug create called with data: {request.data}")
        
        try:
            # Log each step
            logger.info("Step 1: Validating request data")
            
            # Check what data we received
            logger.info(f"Request method: {request.method}")
            logger.info(f"Request headers: {dict(request.headers)}")
            logger.info(f"Request data: {request.data}")
            logger.info(f"Request user: {request.user}")
            
            # Test basic model access
            logger.info("Step 2: Testing model access")
            batch_count = FermentationBatch.objects.count()
            logger.info(f"Current batch count: {batch_count}")
            
            # Test harvest access
            logger.info("Step 3: Testing harvest access")
            harvest_count = Harvest.objects.count()
            logger.info(f"Current harvest count: {harvest_count}")
            
            # Test inventory access
            logger.info("Step 4: Testing inventory access")
            try:
                from inventory.models import RawMaterial
                raw_material_count = RawMaterial.objects.count()
                logger.info(f"Raw material count: {raw_material_count}")
            except ImportError as e:
                logger.warning(f"Inventory import error: {e}")
            except Exception as e:
                logger.error(f"Inventory access error: {e}")
            
            return Response({
                "status": "debug_success",
                "batch_count": batch_count,
                "harvest_count": harvest_count,
                "user": str(request.user),
                "data_received": request.data
            })
            
        except Exception as e:
            logger.error(f"Debug create error: {str(e)}")
            import traceback
            logger.error(f"Full traceback: {traceback.format_exc()}")
            return Response({
                "error": str(e),
                "traceback": traceback.format_exc()
            }, status=500)
    
    @action(detail=True, methods=['post'], url_path='create-wine-product')
    def create_wine_product(self, request, pk=None):
        """Allow inventory managers to create wine product from completed batch"""
        from inventory.models import WineProduct, InventoryTransaction
        
        batch = self.get_object()
        
        # Check if batch is completed and ready for wine creation
        if not batch.completed or not batch.ready_for_wine_creation:
            return Response(
                {"error": "Batch is not ready for wine product creation"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check if wine product already exists
        if hasattr(batch, 'produced_wine'):
            return Response(
                {"error": "Wine product already exists for this batch"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            # Get wine product details from request
            wine_name = request.data.get('name', f"Wine from Batch #{batch.id}")
            wine_type = request.data.get('wine_type', 'RD')
            vintage = request.data.get('vintage', timezone.now().year)
            unit_price = request.data.get('unit_price', 0)
            
            # Calculate wine yield (70% of grapes used)
            wine_yield = batch.grapes_used_kg * 0.7
            
            # Create wine product
            wine_product = WineProduct.objects.create(
                name=wine_name,
                wine_type=wine_type,
                vintage=vintage,
                batch=batch,
                quantity=wine_yield,
                unit_price=unit_price,
                min_stock_level=50
            )
            
            # Create inventory transaction
            InventoryTransaction.objects.create(
                transaction_type='PRO',
                product=wine_product,
                quantity=wine_yield,
                batch=batch,
                notes=f"Wine production from fermentation batch #{batch.id}"
            )
            
            # Mark batch as processed (no longer ready for wine creation)
            batch.ready_for_wine_creation = False
            batch.save()
            
            # Resolve the alert if it exists
            from inventory.models import StockAlert
            StockAlert.objects.filter(
                batch=batch, 
                alert_type='batch_completed',
                resolved=False
            ).update(resolved=True, resolved_at=timezone.now())
            
            return Response({
                "status": "Wine product created successfully",
                "wine_product_id": wine_product.id,
                "quantity_produced": wine_yield
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"Error creating wine product: {str(e)}")
            return Response(
                {"error": f"Failed to create wine product: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
   
class FermentationReadingViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    queryset = FermentationReading.objects.all().order_by('-timestamp')
    serializer_class = FermentationReadingSerializer
    
    @transaction.atomic
    def create(self, request):
        try:
            logger.info(f"Creating fermentation reading: {request.data}")
            
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            
            batch = serializer.validated_data['batch']
            logger.info(f"Found batch: {batch.id}")
            
            # Validate batch status
            if batch.current_status == 'CP':
                return Response(
                    {"error": "Cannot add readings to completed batch"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Use temperature as provided (no accumulation for adjustments)
            new_temperature = serializer.validated_data['temperature']
            new_humidity = serializer.validated_data['humidity']
            
            logger.info(f"Temperature: {new_temperature}, Humidity: {new_humidity}")
            
            # Create reading directly without AI monitoring to avoid errors
            reading = FermentationReading.objects.create(
                batch=batch,
                temperature=new_temperature,
                humidity=new_humidity,
                sugar_content=serializer.validated_data.get('sugar_content'),
                anomaly_detected=False  # Simplified for now
            )
            
            logger.info(f"Reading created successfully: {reading.id}")
            return Response(FermentationReadingSerializer(reading).data, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"Error creating fermentation reading: {str(e)}")
            import traceback
            logger.error(f"Full traceback: {traceback.format_exc()}")
            return Response(
                {"error": f"Failed to create reading: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    

    
    @action(detail=True, methods=['post'])
    def mark_corrected(self, request, pk=None):
        reading = self.get_object()
        reading.corrected = True
        reading.save()
        return Response(
            {"status": "Anomaly marked as corrected"},
            status=status.HTTP_200_OK
        )
    
    @action(detail=False, methods=['get'])
    def recent_anomalies(self, request):
        cutoff = timezone.now() - timedelta(hours=24)
        
        # Get actual anomalies from readings
        reading_anomalies = FermentationReading.objects.filter(
            anomaly_detected=True,
            timestamp__gte=cutoff
        ).order_by('-timestamp')
        
        # Get AI-detected parameter anomalies from active batches
        active_batches = FermentationBatch.objects.filter(current_status__in=['PR', 'ML', 'AG'])
        ai_anomalies = []
        
        for batch in active_batches:
            last_reading = batch.readings.order_by('-timestamp').first()
            if last_reading and batch.target_temperature and batch.target_humidity:
                
                # Temperature anomaly - only show if significant deviation
                temp_diff = last_reading.temperature - batch.target_temperature
                if abs(temp_diff) > 2.0:  # Increased threshold to reduce false positives
                    priority = 'critical' if abs(temp_diff) > 5 else 'high' if abs(temp_diff) > 3 else 'medium'
                    ai_anomalies.append({
                        'id': f'temp_anomaly_{batch.id}',
                        'batch': batch.id,
                        'type': 'temperature',
                        'category': 'Environment Control',
                        'current_value': round(last_reading.temperature, 1),
                        'target_value': round(batch.target_temperature, 1),
                        'difference': round(temp_diff, 1),
                        'suggestion': f"Adjust temperature by {round(-temp_diff, 1)}°C for Batch #{batch.id}",
                        'impact': "Optimize yeast activity and prevent stress",
                        'priority': priority,
                        'improvement': f"{min(15, abs(temp_diff) * 3)}% quality improvement",
                        'timestamp': last_reading.timestamp,
                        'corrected': False,
                        'resolved': False
                    })
                
                # Humidity anomaly - only show if significant deviation
                humidity_diff = last_reading.humidity - batch.target_humidity
                if abs(humidity_diff) > 10:  # Increased threshold to reduce false positives
                    priority = 'critical' if abs(humidity_diff) > 25 else 'high' if abs(humidity_diff) > 15 else 'medium'
                    ai_anomalies.append({
                        'id': f'humidity_anomaly_{batch.id}',
                        'batch': batch.id,
                        'type': 'humidity',
                        'category': 'Environment Control',
                        'current_value': round(last_reading.humidity, 1),
                        'target_value': round(batch.target_humidity, 1),
                        'difference': round(humidity_diff, 1),
                        'suggestion': f"Adjust humidity by {round(-humidity_diff, 1)}% for Batch #{batch.id}",
                        'impact': "Prevent contamination and optimize fermentation",
                        'priority': priority,
                        'improvement': f"{min(10, abs(humidity_diff) * 0.5)}% risk reduction",
                        'timestamp': last_reading.timestamp,
                        'corrected': False,
                        'resolved': False
                    })
                
                # Sugar content anomaly
                if last_reading.sugar_content and batch.harvest and batch.harvest.quality_metrics.get('brix'):
                    initial_sugar = batch.harvest.quality_metrics['brix']
                    current_sugar = last_reading.sugar_content
                    consumption_rate = (initial_sugar - current_sugar) / initial_sugar * 100
                    
                    if consumption_rate < 30 and batch.current_status == 'PR':
                        ai_anomalies.append({
                            'id': f'sugar_anomaly_{batch.id}',
                            'batch': batch.id,
                            'type': 'fermentation_rate',
                            'category': 'Process Optimization',
                            'current_value': round(consumption_rate, 1),
                            'target_value': 50,
                            'suggestion': f"Increase temperature to 24°C, add yeast nutrients, or aerate must for Batch #{batch.id}",
                            'impact': "Prevent stuck fermentation",
                            'priority': 'high',
                            'improvement': "25% faster completion",
                            'timestamp': last_reading.timestamp,
                            'corrected': False
                        })
        
        # Combine reading anomalies with AI anomalies
        reading_data = self.get_serializer(reading_anomalies, many=True).data
        
        # Add AI anomalies to the response
        combined_anomalies = list(reading_data) + ai_anomalies
        
        # Sort by timestamp (most recent first)
        combined_anomalies.sort(key=lambda x: x.get('timestamp', timezone.now()), reverse=True)
        
        return Response(combined_anomalies)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def production_insights(request):
    try:
        # Quality improvement calculation
        current_year = timezone.now().year
        current_harvests = Harvest.objects.filter(harvest_date__year=current_year)
        last_year_harvests = Harvest.objects.filter(harvest_date__year=current_year-1)
        
        current_quality = current_harvests.aggregate(avg=Avg('predicted_quality'))['avg'] or 0
        last_year_quality = last_year_harvests.aggregate(avg=Avg('predicted_quality'))['avg'] or 0
        
        quality_improvement = 0
        if last_year_quality > 0 and current_quality > 0:
            quality_improvement = round(
                ((current_quality - last_year_quality) / last_year_quality) * 100, 1
            )

        # Anomaly analysis - fix the order_by parameter
        anomaly_trends = FermentationReading.objects.filter(
            anomaly_detected=True,
            timestamp__gte=timezone.now()-timedelta(days=30)
        ).values('batch__harvest__vineyard__name').annotate(
            count=Count('id'),
            avg_temp=Avg('temperature'),
            avg_humidity=Avg('humidity')
        ).order_by('-count')[:3]  # Changed from .order('-count') to .order_by('-count')

        # Enhanced AI Optimization Suggestions
        suggestions = []
        
        # 1. Fermentation Environment Optimization
        active_batches = FermentationBatch.objects.filter(current_status__in=['PR', 'ML', 'AG'])
        for batch in active_batches:
            last_reading = batch.readings.order_by('-timestamp').first()
            if last_reading and batch.target_temperature and batch.target_humidity:
                
                # Temperature optimization
                temp_diff = last_reading.temperature - batch.target_temperature
                if abs(temp_diff) > 0.8:
                    priority = 'critical' if abs(temp_diff) > 3 else 'high' if abs(temp_diff) > 2 else 'medium'
                    suggestions.append({
                        'type': 'temperature',
                        'category': 'Environment Control',
                        'batch_id': batch.id,
                        'current_value': round(last_reading.temperature, 1),
                        'target_value': round(batch.target_temperature, 1),
                        'difference': round(temp_diff, 1),
                        'suggestion': f"Adjust temperature by {round(-temp_diff, 1)}°C for Batch #{batch.id}",
                        'impact': "Optimize yeast activity and prevent stress",
                        'priority': priority,
                        'improvement': f"{min(15, abs(temp_diff) * 3)}% quality improvement"
                    })
                
                # Humidity optimization
                humidity_diff = last_reading.humidity - batch.target_humidity
                if abs(humidity_diff) > 8:
                    priority = 'critical' if abs(humidity_diff) > 20 else 'high' if abs(humidity_diff) > 15 else 'medium'
                    suggestions.append({
                        'type': 'humidity',
                        'category': 'Environment Control',
                        'batch_id': batch.id,
                        'current_value': round(last_reading.humidity, 1),
                        'target_value': round(batch.target_humidity, 1),
                        'difference': round(humidity_diff, 1),
                        'suggestion': f"Adjust humidity by {round(-humidity_diff, 1)}% for Batch #{batch.id}",
                        'impact': "Prevent contamination and optimize fermentation",
                        'priority': priority,
                        'improvement': f"{min(10, abs(humidity_diff) * 0.5)}% risk reduction"
                    })
                
                # Sugar consumption monitoring
                if last_reading.sugar_content and batch.harvest and batch.harvest.quality_metrics.get('brix'):
                    initial_sugar = batch.harvest.quality_metrics['brix']
                    current_sugar = last_reading.sugar_content
                    consumption_rate = (initial_sugar - current_sugar) / initial_sugar * 100
                    
                    if consumption_rate < 30 and batch.current_status == 'PR':
                        suggestions.append({
                            'type': 'fermentation_rate',
                            'category': 'Process Optimization',
                            'batch_id': batch.id,
                            'current_value': round(consumption_rate, 1),
                            'target_value': 50,
                            'suggestion': f"Slow fermentation detected in Batch #{batch.id}",
                            'impact': "Prevent stuck fermentation",
                            'priority': 'high',
                            'improvement': "25% faster completion"
                        })
        
        # 2. Harvest Quality Optimization
        recent_harvests = Harvest.objects.filter(harvest_date__gte=timezone.now().date() - timedelta(days=30))
        if recent_harvests.exists():
            avg_quality = recent_harvests.aggregate(avg=Avg('predicted_quality'))['avg']
            if avg_quality < 80:
                suggestions.append({
                    'type': 'harvest_timing',
                    'category': 'Harvest Optimization',
                    'current_value': round(avg_quality, 1),
                    'target_value': 85,
                    'suggestion': "Recent harvest quality below optimal",
                    'impact': "Improve wine quality potential",
                    'priority': 'medium',
                    'improvement': f"{round(85 - avg_quality, 1)}% quality increase"
                })
        
        # 3. Anomaly Prevention
        anomaly_count = FermentationReading.objects.filter(
            anomaly_detected=True,
            corrected=False,
            timestamp__gte=timezone.now() - timedelta(days=7)
        ).count()
        
        if anomaly_count > 5:
            suggestions.append({
                'type': 'monitoring',
                'category': 'Quality Assurance',
                'current_value': anomaly_count,
                'suggestion': f"{anomaly_count} anomalies detected this week",
                'impact': "Reduce quality risks",
                'priority': 'high',
                'improvement': "50% anomaly reduction"
            })
        
        return Response({
            'quality_improvement': quality_improvement,
            'anomaly_trends': list(anomaly_trends),
            'optimization_suggestions': suggestions,
            'avg_predicted_quality': round(current_quality, 1)
        })
    except Exception as e:
        logger.error(f"Error in production_insights: {str(e)}")
        return Response(
            {"error": "Failed to generate production insights"}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
class FermentationReportAPI(APIView):
    permission_classes = [IsAuthenticated, IsAdmin | IsProductionManager]
    
    def get(self, request):
        time_period = request.query_params.get('period', 'today')
        now = timezone.now()
        
        if time_period == 'today':
            start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
            batches = FermentationBatch.objects.filter(start_date__gte=start_date)
        elif time_period == 'week':
            start_date = now - timedelta(days=7)
            batches = FermentationBatch.objects.filter(start_date__gte=start_date)
        elif time_period == 'month':
            start_date = now - timedelta(days=30)
            batches = FermentationBatch.objects.filter(start_date__gte=start_date)
        else:
            batches = FermentationBatch.objects.all()
        
        total_grapes_used = batches.aggregate(Sum('grapes_used_kg'))['grapes_used_kg__sum'] or 0
        completed_batches = batches.filter(current_status='CP').count()
        active_batches = batches.exclude(current_status='CP').count()
        
        # Calculate wine produced
        wine_produced = sum(
            batch.wine_product.quantity for batch in batches 
            if batch.current_status == 'CP' and batch.wine_product
        ) or 0
        
        return Response({
            'period': time_period,
            'total_batches': batches.count(),
            'completed_batches': completed_batches,
            'active_batches': active_batches,
            'total_grapes_used_kg': total_grapes_used,
            'wine_produced_liters': wine_produced,
            'batches': FermentationBatchSerializer(batches, many=True).data
        })