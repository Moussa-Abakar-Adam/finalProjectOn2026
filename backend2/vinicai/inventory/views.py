from rest_framework.decorators import api_view, permission_classes, action
from rest_framework import viewsets, generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Sum, F, ExpressionWrapper, DecimalField, Q
from django.core.exceptions import ValidationError
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from datetime import datetime
from .models import (
    Supplier, RawMaterialType, RawMaterial, WineProduct, 
    StockAlert, InventoryTransaction, Order, SupplierDelivery, 
    DistributionRoute, Location, Vehicle
)
from .serializers import (
    SupplierSerializer, RawMaterialTypeSerializer, RawMaterialSerializer,
    WineProductSerializer, StockAlertSerializer, InventoryTransactionSerializer,
    OrderSerializer, SupplierDeliverySerializer, DistributionRouteSerializer,
    LocationSerializer, VehicleSerializer
)
from users.permissions import IsAdmin, IsInventoryManager, IsProductionManager
from .ml_services import predict_delivery_by_region, optimize_distribution_routes, train_route_model
from .utils.geocoding import geocoding_service
from .utils.route_optimizer import get_smart_route, check_delivery_alerts
from .analytics import get_market_trends, get_financial_operational_reports, get_strategic_insights

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def current_user(request):
    """Get current authenticated user details"""
    user = request.user
    return Response({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'name': user.username
    })

class SupplierViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    filterset_fields = ['name', 'reliability_score']
    
    def get_queryset(self):
        return Supplier.objects.all().order_by('name')
    
class RawMaterialTypeViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = RawMaterialType.objects.all()
    serializer_class = RawMaterialTypeSerializer
    
    def get_queryset(self):
        return RawMaterialType.objects.all().order_by('name')

class RawMaterialViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager | IsProductionManager]
    queryset = RawMaterial.objects.select_related('material_type', 'supplier').filter(is_active=True)
    serializer_class = RawMaterialSerializer
    filterset_fields = ['material_type', 'supplier', 'needs_reorder']
    search_fields = ['material_type__name', 'supplier__name']
    
    def create(self, request, *args, **kwargs):
        data = request.data.copy()
        
        # Handle harvest materials
        harvest_id = data.get('harvest_id')
        
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        
        # For harvest materials, we'll handle the supplier creation in the serializer
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
    
    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        if 'quantity' in request.data:
            instance.quantity = request.data['quantity']
            instance.save(update_fields=['quantity'])
            return Response(RawMaterialSerializer(instance).data)
        return super().partial_update(request, *args, **kwargs)
    
    def destroy(self, request, *args, **kwargs):
        raw_material = self.get_object()
        
        try:
            # Check for active fermentation batches
            if hasattr(raw_material, 'fermentation_batches'):
                active_batches = raw_material.fermentation_batches.filter(
                    Q(current_status='PR') | Q(current_status='ML') | Q(current_status='AG')
                )
                
                if active_batches.exists():
                    batch_ids = list(active_batches.values_list('id', flat=True))
                    return Response(
                        {
                            "error": f"Cannot delete raw material. It is used in active fermentation batches: {batch_ids}",
                            "batch_ids": batch_ids
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )
            
            # Perform the deletion
            material_name = raw_material.material_type.name if raw_material.material_type else 'Unknown'
            raw_material.delete()
            
            return Response(
                {"message": f"Raw material '{material_name}' deleted successfully"},
                status=status.HTTP_200_OK
            )
            
        except ValidationError as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            return Response(
                {"error": f"Failed to delete raw material: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    
class HarvestSuppliersAPI(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    
    def get(self, request):
        try:
            from production.models import Harvest
            from production.serializers import HarvestSerializer
            
            # Get recent harvests
            harvests = Harvest.objects.all().order_by('-harvest_date')[:10]
            serializer = HarvestSerializer(harvests, many=True)
            
            # Format as supplier-like objects for the dropdown
            harvest_options = [{
                'id': f"harvest_{harvest.id}",
                'name': f"Harvest: {harvest.vineyard.name} - {harvest.harvest_date}",
                'is_harvest': True,
                'harvest_id': harvest.id
            } for harvest in harvests]
            
            return Response(harvest_options)
        except ImportError:
            return Response([])
          
class HarvestRawMaterialsAPI(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    serializer_class = RawMaterialTypeSerializer
    
    def get_queryset(self):
        # Return material types that are relevant to harvests (like Grapes)
        return RawMaterialType.objects.filter(name__icontains='grape')
    
class WineProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = WineProduct.objects.select_related('batch')
    serializer_class = WineProductSerializer
    filterset_fields = ['wine_type', 'vintage']
    search_fields = ['name']
    
    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        if 'quantity' in request.data:
            instance.quantity = request.data['quantity']
            instance.save(update_fields=['quantity'])
            return Response(WineProductSerializer(instance).data)
        return super().partial_update(request, *args, **kwargs)

class StockAlertViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    serializer_class = StockAlertSerializer
    queryset = StockAlert.objects.all()  # Add this line
    
    def get_queryset(self):
        queryset = StockAlert.objects.select_related('material', 'product')
        
        resolved = self.request.query_params.get('resolved', None)
        if resolved == 'true':
            queryset = queryset.filter(resolved=True)
        elif resolved == 'false':
            queryset = queryset.filter(resolved=False)
        
        priority = self.request.query_params.get('priority', None)
        if priority:
            queryset = queryset.filter(priority=priority)
        
        return queryset
    
    def get_queryset(self):
        queryset = StockAlert.objects.select_related('material', 'product')
        
        resolved = self.request.query_params.get('resolved', None)
        if resolved == 'true':
            queryset = queryset.filter(resolved=True)
        elif resolved == 'false':
            queryset = queryset.filter(resolved=False)
        
        priority = self.request.query_params.get('priority', None)
        if priority:
            queryset = queryset.filter(priority=priority)
        
        return queryset
    
    def update(self, request, *args, **kwargs):
        if request.method == 'PATCH':
            return self.partial_update(request, *args, **kwargs)
        return super().update(request, *args, **kwargs)
    
    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

class InventoryTransactionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = InventoryTransaction.objects.select_related(
        'material', 'product', 'batch'
    )
    serializer_class = InventoryTransactionSerializer
    filterset_fields = ['transaction_type', 'material', 'product', 'batch']
    ordering_fields = ['transaction_date']

class LocationViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = Location.objects.all()
    serializer_class = LocationSerializer

class VehicleViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = Vehicle.objects.all()
    serializer_class = VehicleSerializer

class InventoryDashboardAPI(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    
    def get(self, request, *args, **kwargs):
        from .models import StockAlert, RawMaterial, WineProduct
        
        raw_material_value_expr = ExpressionWrapper(
            F('quantity') * F('unit_cost'),
            output_field=DecimalField()
        )
        
        wine_product_value_expr = ExpressionWrapper(
            F('quantity') * F('unit_price'),
            output_field=DecimalField()
        )
        
        raw_material_agg = RawMaterial.objects.aggregate(
            total=Sum(raw_material_value_expr)
        )
        raw_material_value = raw_material_agg['total'] or 0
        
        wine_product_agg = WineProduct.objects.aggregate(
            total=Sum(wine_product_value_expr)
        )
        wine_product_value = wine_product_agg['total'] or 0
        
        data = {
            'alerts': {
                'critical': StockAlert.objects.filter(priority=3, resolved=False).count(),
                'warning': StockAlert.objects.filter(priority=2, resolved=False).count(),
                'info': StockAlert.objects.filter(priority=1, resolved=False).count(),
            },
            'low_stock_materials': RawMaterial.objects.filter(
                quantity__lt=0.2 * F('optimal_quantity')
            ).count(),
            'reorder_needed': RawMaterial.objects.filter(needs_reorder=True).count(),
            'low_stock_products': WineProduct.objects.filter(
                quantity__lt=F('min_stock_level')
            ).count(),
            'total_inventory_value': raw_material_value + wine_product_value
        }
        return Response(data)

class ProductionRecommendationAPI(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    serializer_class = WineProductSerializer
    
    def get_queryset(self):
        return WineProduct.objects.filter(
            predicted_demand__gt=F('quantity') * 1.2
        ).order_by('-predicted_demand')

class RunDailyAnalysis(APIView):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]

    def post(self, request):
        from django.db.models import F
        from datetime import date, timedelta
        from .models import StockAlert
        
        # Check for low stock raw materials
        low_raw_materials = RawMaterial.objects.filter(
            quantity__lt=0.2 * F('optimal_quantity')
        )
        
        for material in low_raw_materials:
            # Determine supplier name
            supplier_name = 'No supplier'
            if material.supplier:
                supplier_name = material.supplier.name
            elif hasattr(material, 'harvest') and material.harvest:
                supplier_name = f"Harvest: {material.harvest.vineyard.name}"
            elif material.is_harvest_material:
                supplier_name = 'Local Vineyard'
            
            StockAlert.objects.update_or_create(
                material=material,
                alert_type='low_stock',
                resolved=False,
                defaults={
                    'message': f"Low stock: {material.material_type.name} from {supplier_name} ({material.quantity}/{material.optimal_quantity})",
                    'priority': 3 if material.quantity < 0.1 * material.optimal_quantity else 2,
                }
            )
        
        # Check for expiring raw materials (within 30 days)
        expiring_materials = RawMaterial.objects.filter(
            expiration_date__lte=date.today() + timedelta(days=30),
            expiration_date__gte=date.today(),
            is_active=True
        )
        
        for material in expiring_materials:
            days_until_expiry = (material.expiration_date - date.today()).days
            supplier_name = 'No supplier'
            if material.supplier:
                supplier_name = material.supplier.name
            elif hasattr(material, 'harvest') and material.harvest:
                supplier_name = f"Harvest: {material.harvest.vineyard.name}"
            elif material.is_harvest_material:
                supplier_name = 'Local Vineyard'
            
            priority = 3 if days_until_expiry <= 7 else 2 if days_until_expiry <= 14 else 1
            
            StockAlert.objects.update_or_create(
                material=material,
                alert_type='expiring',
                resolved=False,
                defaults={
                    'message': f"Expiring soon: {material.material_type.name} from {supplier_name} expires in {days_until_expiry} days",
                    'priority': priority,
                }
            )
        
        # Check for expiring wine products (within 30 days)
        expiring_products = WineProduct.objects.filter(
            expiration_date__lte=date.today() + timedelta(days=30),
            expiration_date__gte=date.today()
        )
        
        for product in expiring_products:
            days_until_expiry = (product.expiration_date - date.today()).days
            priority = 3 if days_until_expiry <= 7 else 2 if days_until_expiry <= 14 else 1
            
            StockAlert.objects.update_or_create(
                product=product,
                alert_type='expiring',
                resolved=False,
                defaults={
                    'message': f"Wine expiring soon: {product.name} ({product.get_wine_type_display()} {product.vintage}) expires in {days_until_expiry} days",
                    'priority': priority,
                }
            )
        
        # Check for low stock wine products
        low_wine_products = WineProduct.objects.filter(
            quantity__lt=F('min_stock_level')
        )
        
        for product in low_wine_products:
            StockAlert.objects.update_or_create(
                product=product,
                alert_type='low_stock',
                resolved=False,
                defaults={
                    'message': f"Low stock: {product.name} ({product.quantity}/{product.min_stock_level})",
                    'priority': 3 if product.quantity < 0.5 * product.min_stock_level else 2,
                }
            )
        
        # Check for reorder needed materials
        reorder_needed = RawMaterial.objects.filter(
            needs_reorder=True
        )
        
        for material in reorder_needed:
            # Determine supplier name
            supplier_name = 'No supplier'
            if material.supplier:
                supplier_name = material.supplier.name
            elif hasattr(material, 'harvest') and material.harvest:
                supplier_name = f"Harvest: {material.harvest.vineyard.name}"
            elif material.is_harvest_material:
                supplier_name = 'Local Vineyard'
            
            StockAlert.objects.update_or_create(
                material=material,
                alert_type='reorder',
                resolved=False,
                defaults={
                    'message': f"Reorder needed: {material.material_type.name} from {supplier_name}",
                    'priority': 3,
                }
            )
        
        return Response({
            "status": "Analysis completed",
            "raw_material_alerts": low_raw_materials.count(),
            "wine_product_alerts": low_wine_products.count(),
            "reorder_alerts": reorder_needed.count(),
            "expiration_alerts": expiring_materials.count(),
            "expiring_wine_alerts": expiring_products.count()
        })

class OrderViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = Order.objects.select_related('product', 'delivery_location', 'assigned_route')
    serializer_class = OrderSerializer
    filterset_fields = ['status', 'product', 'customer_name']
    search_fields = ['customer_name', 'customer_email', 'shipping_address']
    ordering_fields = ['order_date', 'status']
    ordering = ['-order_date']
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        product_id = serializer.validated_data['product'].id
        quantity = serializer.validated_data['quantity']
        
        try:
            product = WineProduct.objects.get(id=product_id)
            if product.quantity < quantity:
                return Response(
                    {"error": f"Insufficient stock. Available: {product.quantity}"},
                    status=status.HTTP_400_BAD_REQUEST
                )
        except WineProduct.DoesNotExist:
            return Response(
                {"error": "Product not found"},
                status=status.HTTP_404_NOT_FOUND
            )
        
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
    
    @action(detail=False, methods=['post'])
    def get_smart_routes(self, request):
        """Get AI-powered smart route recommendations"""
        destination = request.data.get('destination')
        quantity = int(request.data.get('quantity', 1))
        time_of_day = request.data.get('time_of_day', 12)
        
        if not destination:
            return Response({"error": "destination is required"}, status=400)
        
        route_data = get_smart_route(
            destination=destination,
            quantity=quantity,
            time_of_day=time_of_day
        )
        
        return Response(route_data)
    
    @action(detail=False, methods=['get'])
    def delivery_alerts(self, request):
        """Get delivery delay alerts"""
        alerts = check_delivery_alerts()
        return Response({'alerts': alerts})
    
    @action(detail=False, methods=['post'])
    def get_route_recommendations(self, request):
        """Get AI route recommendations for an order with enhanced features"""
        shipping_address = request.data.get('shipping_address')
        quantity = int(request.data.get('quantity', 1))
        
        if not shipping_address:
            return Response({"error": "shipping_address is required"}, status=400)
        
        # Get warehouse location (source)
        warehouse = Location.objects.filter(name__icontains="warehouse", region="Kigali").first()
        if not warehouse:
            warehouse = Location.objects.create(
                name="Main Warehouse - Kigali",
                address="Kigali, Rwanda",
                longitude=30.0588,
                latitude=-1.9441,
                region="Kigali"
            )
        
        # Calculate distance with better accuracy and fallbacks
        coordinates = geocoding_service.geocode_address(shipping_address)
        if coordinates:
            # Use haversine formula for better distance calculation
            from math import radians, cos, sin, asin, sqrt
            
            def haversine(lon1, lat1, lon2, lat2):
                lon1, lat1, lon2, lat2 = map(radians, [lon1, lat1, lon2, lat2])
                dlon = lon2 - lon1
                dlat = lat2 - lat1
                a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
                c = 2 * asin(sqrt(a))
                r = 6371  # Radius of earth in kilometers
                return c * r
            
            distance = haversine(warehouse.longitude, warehouse.latitude, coordinates[0], coordinates[1])
        else:
            # Smart fallback based on common Rwanda destinations
            address_lower = shipping_address.lower()
            if 'huye' in address_lower or 'butare' in address_lower:
                distance = 120
            elif 'musanze' in address_lower or 'ruhengeri' in address_lower:
                distance = 95
            elif 'rubavu' in address_lower or 'gisenyi' in address_lower:
                distance = 150
            elif 'nyagatare' in address_lower:
                distance = 170
            elif 'rusizi' in address_lower or 'cyangugu' in address_lower:
                distance = 200
            elif 'kigali' in address_lower:
                distance = 25
            else:
                distance = 75  # Default for unknown locations
        
        # Enhanced time-of-day and traffic analysis
        current_hour = datetime.now().hour
        if current_hour < 8:
            time_of_day = 0  # Early morning - low traffic
            traffic_multiplier = 0.8
        elif current_hour < 12:
            time_of_day = 0  # Morning - moderate traffic
            traffic_multiplier = 1.0
        elif current_hour < 17:
            time_of_day = 1  # Afternoon - high traffic
            traffic_multiplier = 1.3
        elif current_hour < 20:
            time_of_day = 2  # Evening - peak traffic
            traffic_multiplier = 1.5
        else:
            time_of_day = 2  # Night - low traffic
            traffic_multiplier = 0.9
        
        # Generate route options with historical data consideration
        routes = []
        vehicle_configs = [
            {'type': 0, 'name': 'Small Van', 'capacity': 500, 'fuel_efficiency': 12},
            {'type': 1, 'name': 'Medium Truck', 'capacity': 1000, 'fuel_efficiency': 8},
            {'type': 2, 'name': 'Large Truck', 'capacity': 2000, 'fuel_efficiency': 6}
        ]
        
        for i, vehicle in enumerate(vehicle_configs):
            # Check if vehicle can handle the quantity
            if quantity > vehicle['capacity']:
                continue
                
            base_time, base_cost = predict_delivery_by_region(
                distance, vehicle['type'], time_of_day, 1, 0.5, "Kigali"
            )
            
            # Apply traffic and fuel efficiency adjustments
            adjusted_time = base_time * traffic_multiplier
            fuel_cost = (distance / vehicle['fuel_efficiency']) * 1.5  # $1.5 per liter
            adjusted_cost = base_cost + fuel_cost
            
            routes.append({
                'id': i,
                'vehicle_type': vehicle['name'],
                'route_description': f"Kigali → {shipping_address[:30]}... ({vehicle['name']})",
                'estimated_time': round(adjusted_time, 1),
                'estimated_cost': round(adjusted_cost, 2),
                'distance_km': round(distance, 1),
                'capacity': vehicle['capacity'],
                'fuel_efficiency': vehicle['fuel_efficiency'],
                'traffic_factor': traffic_multiplier,
                'recommended': vehicle['type'] == 1 and quantity <= vehicle['capacity']
            })
        
        if not routes:
            return Response({"error": "No suitable vehicles available for this quantity"}, status=400)
        
        # Sort routes by different criteria
        routes_by_cost = sorted(routes, key=lambda x: x['estimated_cost'])
        routes_by_time = sorted(routes, key=lambda x: x['estimated_time'])
        
        # Find recommended route (best balance of cost and time)
        for route in routes:
            if route['recommended']:
                recommended_route = route
                break
        else:
            recommended_route = routes_by_cost[0]  # Fallback to cheapest
        
        return Response({
            'routes': routes,
            'cheapest_route': routes_by_cost[0],
            'fastest_route': routes_by_time[0],
            'recommended_route': recommended_route,
            'analysis': {
                'distance_km': round(distance, 1),
                'traffic_conditions': 'High' if traffic_multiplier > 1.2 else 'Moderate' if traffic_multiplier > 0.9 else 'Low',
                'time_of_day': ['Morning', 'Afternoon', 'Evening'][time_of_day],
                'source': 'Kigali Warehouse',
                'destination': shipping_address,
                'geocoding_status': 'Success' if coordinates else 'Estimated',
                'coordinates_found': bool(coordinates)
            }
        })
    
    @action(detail=True, methods=['patch'])
    def update_status(self, request, pk=None):
        """Update order status with delivery tracking"""
        order = self.get_object()
        new_status = request.data.get('status')
        
        if new_status not in ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'WELL_DONE', 'CANCELLED']:
            return Response({"error": "Invalid status"}, status=400)
        
        # Track actual delivery time
        if new_status in ['DELIVERED', 'WELL_DONE'] and not order.actual_delivery_time:
            from django.utils import timezone
            order.actual_delivery_time = timezone.now()
        
        order.status = new_status
        order.save()
        
        return Response({"message": f"Order status updated to {new_status}", "status": new_status})
    
    @action(detail=True, methods=['post'])
    def cancel_order(self, request, pk=None):
        """Cancel order and restore inventory"""
        order = self.get_object()
        
        if order.status in ['DELIVERED', 'CANCELLED']:
            return Response({"error": "Cannot cancel this order"}, status=400)
        
        # Restore inventory if it was deducted
        if order.status in ['PROCESSING', 'SHIPPED']:
            order.product.quantity += order.quantity
            order.product.save()
        
        order.status = 'CANCELLED'
        order.save()
        
        return Response({"message": "Order cancelled and inventory restored"})
    
    @action(detail=True, methods=['post'])
    def confirm_with_route(self, request, pk=None):
        """Confirm order with selected route and create distribution route"""
        order = self.get_object()
        route_data = request.data
        
        if order.status != 'PENDING':
            return Response({"error": "Order already processed"}, status=400)
        
        if order.product.quantity < order.quantity:
            return Response({"error": f"Insufficient stock. Available: {order.product.quantity}"}, status=400)
        
        # Deduct inventory
        order.product.quantity -= order.quantity
        order.product.save()
        
        # Create inventory transaction record
        InventoryTransaction.objects.create(
            transaction_type='SHP',
            product=order.product,
            quantity=order.quantity,
            notes=f"Shipped for order #{order.id} to {order.customer_name}"
        )
        
        # Get warehouse location
        warehouse = Location.objects.filter(name__icontains="warehouse", region="Kigali").first()
        if not warehouse:
            warehouse = Location.objects.create(
                name="Main Warehouse - Kigali",
                address="Kigali, Rwanda",
                longitude=30.0588,
                latitude=-1.9441,
                region="Kigali"
            )
        
        # Create distribution route if route data provided
        if route_data and 'estimated_time' in route_data:
            route = DistributionRoute.objects.create(
                route_type='CUSTOMER',
                origin=warehouse,
                destination=order.delivery_location,
                distance_km=route_data.get('distance_km', 50),
                estimated_hours=route_data.get('estimated_time', 2),
                cost=route_data.get('estimated_cost', 100),
                vehicle_type=1,  # Default medium truck
                recommended=True,
                region="Kigali"
            )
            order.assigned_route = route
        
        order.status = 'PROCESSING'
        order.save()
        
        # Send real-time notification
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            "logistics_updates",
            {
                "type": "logistics.update",
                "data": {
                    "type": "order_confirmed",
                    "order_id": order.id,
                    "customer": order.customer_name,
                    "product": order.product.name,
                    "route": route_data
                }
            }
        )
        
        return Response({
            "message": "Order confirmed and inventory updated",
            "order_id": order.id,
            "new_stock_level": order.product.quantity,
            "route_assigned": bool(order.assigned_route),
            "estimated_delivery": route_data.get('estimated_time', 'N/A')
        })

@action(detail=True, methods=['post'])
def approve_order(self, request, pk=None):
    """Approve an order and predict delivery metrics"""
    order = self.get_object()
    
    # Check stock availability
    if order.product.quantity < order.quantity:
        return Response(
            {"error": f"Insufficient stock. Available: {order.product.quantity}"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Deduct product quantity from inventory
    order.product.quantity -= order.quantity
    order.product.save()
    
    # Get or create warehouse location (Kigali)
    warehouse = Location.objects.filter(
        name__icontains="warehouse", 
        region="Kigali"
    ).first()
    
    if not warehouse:
        # Create main warehouse in Kigali with direct coordinates
        warehouse = Location.objects.create(
            name="Main Warehouse - Kigali",
            address="Kigali, Rwanda",
            longitude=30.0588,  # Use direct float values
            latitude=-1.9441,   # instead of Point
            region="Kigali"
        )
    
    # Ensure delivery location has coordinates
    if order.delivery_location.longitude is None or order.delivery_location.latitude is None:
        coordinates = geocoding_service.geocode_address(
            order.delivery_location.address
        )
        if coordinates:
            order.delivery_location.longitude = coordinates[0]
            order.delivery_location.latitude = coordinates[1]
            order.delivery_location.save()
    
    # Calculate distance
    distance = warehouse.distance_to(order.delivery_location)
    
    if not distance:
        # Fallback: estimate based on region
        if order.delivery_location.region == "Kigali":
            distance = 15  # Average distance within Kigali
        else:
            # Estimate inter-city distances based on region
            region_distances = {
                "Kampala": 350, "Nairobi": 550, "Dar es Salaam": 900,
                "Bujumbura": 250, "Mombasa": 800, "Arusha": 450
            }
            distance = region_distances.get(
                order.delivery_location.region, 
                300  # Default distance
            )
    
    current_hour = datetime.now().hour
    if current_hour < 12:
        time_of_day = 0
    elif current_hour < 17:
        time_of_day = 1
    else:
        time_of_day = 2
    
    region = order.delivery_location.region or "Kigali"
    
    predicted_time, predicted_cost = predict_delivery_by_region(
        distance_km=distance,
        vehicle_type=1,  # Default to medium truck
        time_of_day=time_of_day,
        road_conditions=1,  # Default to average
        traffic_level=0.6 if time_of_day == 1 else 0.4,
        region=region
    )
    
    # Update order with predictions
    order.status = 'PROCESSING'
    order.save()
    
    # Create a distribution route for this order
    route = DistributionRoute.objects.create(
        route_type='CUSTOMER',
        origin=warehouse,
        destination=order.delivery_location,
        distance_km=distance,
        estimated_hours=predicted_time,
        cost=predicted_cost,
        vehicle_type=1,
        time_of_day=time_of_day,
        region=region,
        recommended=True
    )
    
    order.assigned_route = route
    order.save()
    
    # Add predictions to the order object for serialization
    order._predicted_delivery_time = predicted_time
    order._predicted_delivery_cost = predicted_cost
    
    # Return response with predictions
    serializer = self.get_serializer(order)
    response_data = serializer.data
    response_data['predicted_delivery_time'] = predicted_time
    response_data['predicted_delivery_cost'] = float(predicted_cost)
    response_data['calculated_distance_km'] = distance
    
    return Response(response_data)

class SupplierDeliveryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = SupplierDelivery.objects.select_related('supplier', 'raw_material')
    serializer_class = SupplierDeliverySerializer
    
    @action(detail=False, methods=['get'])
    def real_time_status(self, request):
        """Get real-time status of all deliveries"""
        deliveries = self.get_queryset()
        serializer = self.get_serializer(deliveries, many=True)
        return Response(serializer.data)
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        raw_material = serializer.validated_data['raw_material']
        quantity = serializer.validated_data['quantity']
        
        raw_material.quantity += quantity
        raw_material.save()
        
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

class DistributionRouteViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    queryset = DistributionRoute.objects.select_related('origin', 'destination', 'vehicle')
    serializer_class = DistributionRouteSerializer
    
    @action(detail=False, methods=['post'])
    def get_recommendations(self, request):
        """Get AI-recommended routes based on orders and constraints"""
        orders = request.data.get('orders', [])
        available_vehicles = request.data.get('available_vehicles', [])
        
        if not orders or not available_vehicles:
            return Response(
                {"error": "Orders and available_vehicles are required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Get route recommendations using OR-Tools
        recommended_routes = optimize_distribution_routes(orders, available_vehicles)
        
        # Save recommended routes to database
        saved_routes = []
        for route in recommended_routes:
            # Get or create warehouse location
            warehouse = Location.objects.filter(
                name__icontains="warehouse", 
                region="Kigali"
            ).first()
            
            if not warehouse:
                # Create warehouse with direct longitude/latitude instead of Point
                warehouse = Location.objects.create(
                    name="Main Warehouse - Kigali",
                    address="Kigali, Rwanda",
                    longitude=30.0588,  # Use direct float values
                    latitude=-1.9441,   # instead of Point
                    region="Kigali"
                )
            
            # Create a destination location
            destination = Location.objects.create(
                name="Multiple Locations",
                address="Various destinations",
                region="Multiple"
            )
            
            route_obj = DistributionRoute.objects.create(
                route_type='CUSTOMER',
                origin=warehouse,
                destination=destination,
                distance_km=route['total_distance'],
                estimated_hours=route['estimated_time'],
                cost=route['estimated_cost'],
                recommended=True,
                vehicle_type=route['vehicle_type'],
                region="Kigali"
            )
            saved_routes.append(route_obj)
        
        # Send real-time update
        self.send_route_updates(saved_routes)
        
        # Return serialized data
        serializer = self.get_serializer(saved_routes, many=True)
        return Response(serializer.data)
        
        def send_route_updates(self, routes):
            """Send real-time updates for new routes"""
            channel_layer = get_channel_layer()
            for route in routes:
                async_to_sync(channel_layer.group_send)(
                    "logistics_updates",
                    {
                        "type": "logistics.update",
                        "data": {
                            "type": "route_update",
                            "route": DistributionRouteSerializer(route).data
                        }
                    }
                )
    
    @action(detail=False, methods=['post'])
    def predict_metrics(self, request):
        """Predict delivery time and cost for a specific route"""
        distance_km = request.data.get('distance_km')
        vehicle_type = request.data.get('vehicle_type', 1)
        time_of_day = request.data.get('time_of_day', 1)
        road_conditions = request.data.get('road_conditions', 1)
        traffic_level = request.data.get('traffic_level', 0.5)
        region = request.data.get('region', 'Kigali')
        
        if not distance_km:
            return Response(
                {"error": "distance_km is required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        predicted_time, predicted_cost = predict_delivery_by_region(
            distance_km, vehicle_type, time_of_day, road_conditions, traffic_level, region
        )
        
        return Response({
            'predicted_time_hours': predicted_time,
            'predicted_cost': predicted_cost
        })

class LogisticsDashboard(APIView):
    permission_classes = [IsAuthenticated, IsAdmin | IsInventoryManager]
    
    def get(self, request):
        # Get all active deliveries and distribution routes
        supplier_deliveries = SupplierDelivery.objects.filter(
            status__in=['SCHEDULED', 'IN_TRANSIT']
        ).select_related('supplier', 'raw_material')
        
        customer_routes = DistributionRoute.objects.filter(
            route_type='CUSTOMER'
        ).select_related('origin', 'destination')[:10]  # Last 10 routes
        
        # Serialize data
        delivery_serializer = SupplierDeliverySerializer(supplier_deliveries, many=True)
        route_serializer = DistributionRouteSerializer(customer_routes, many=True)
        
        return Response({
            'supplier_deliveries': delivery_serializer.data,
            'customer_routes': route_serializer.data
        })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def optimize_routes(request):
    """Optimize multiple delivery routes using AI"""
    orders = request.data.get('orders', [])
    available_vehicles = request.data.get('available_vehicles', [])
    
    if not orders or not available_vehicles:
        return Response(
            {"error": "Orders and available_vehicles are required"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Get route recommendations using OR-Tools with Kigali-specific parameters
    recommended_routes = optimize_distribution_routes(orders, available_vehicles)
    
    # Save recommended routes to database
    saved_routes = []
    for route in recommended_routes:
        # Get or create warehouse location
        warehouse = Location.objects.filter(
            name__icontains="warehouse", 
            region="Kigali"
        ).first()
        
        if not warehouse:
            # Create warehouse with direct longitude/latitude instead of Point
            warehouse = Location.objects.create(
                name="Main Warehouse - Kigali",
                address="Kigali, Rwanda",
                longitude=30.0588,
                latitude=-1.9441,
                region="Kigali"
            )
        
        # Create a destination location
        destination = Location.objects.create(
            name="Multiple Locations",
            address="Various destinations",
            region="Multiple"
        )
        
        route_obj = DistributionRoute.objects.create(
            route_type='CUSTOMER',
            origin=warehouse,
            destination=destination,
            distance_km=route['total_distance'],
            estimated_hours=route['estimated_time'],
            cost=route['estimated_cost'],
            recommended=True,
            vehicle_type=route['vehicle_type'],
            region="Kigali"
        )
        saved_routes.append(route_obj)
    
    # Send real-time update
    channel_layer = get_channel_layer()
    for route in saved_routes:
        async_to_sync(channel_layer.group_send)(
            "logistics_updates",
            {
                "type": "logistics.update",
                "data": {
                    "type": "route_optimized",
                    "route": DistributionRouteSerializer(route).data
                }
            }
        )
    
    # Return serialized data
    serializer = DistributionRouteSerializer(saved_routes, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def train_route_models(request):
    """Endpoint to train the ML models for route optimization"""
    region = request.data.get('region', 'default')
    
    try:
        time_mae, cost_mae = train_route_model(region)
        return Response({
            "status": f"Models trained successfully for {region}",
            "time_mae": time_mae,
            "cost_mae": cost_mae
        })
    except Exception as e:
        return Response(
            {"error": f"Failed to train models: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def market_trends_analysis(request):
    """Get market trends and consumer insights from actual data"""
    try:
        trends_data = get_market_trends()
        return Response(trends_data)
    except Exception as e:
        return Response(
            {"error": f"Failed to generate market trends: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def financial_operational_reports(request):
    """Get financial and operational reports from actual data"""
    try:
        reports_data = get_financial_operational_reports()
        return Response(reports_data)
    except Exception as e:
        return Response(
            {"error": f"Failed to generate financial reports: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def strategic_planning_insights(request):
    """Get strategic planning insights from data analysis"""
    try:
        insights_data = get_strategic_insights()
        return Response(insights_data)
    except Exception as e:
        return Response(
            {"error": f"Failed to generate strategic insights: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )