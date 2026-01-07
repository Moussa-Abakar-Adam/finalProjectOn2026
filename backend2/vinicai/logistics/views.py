from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Avg, Q, F
from django.db import models
from django.utils import timezone
from datetime import timedelta
from .models import Driver, Vehicle, Shipment, TrackingUpdate, SupplierDelivery, DeliveryUpdate
from .serializers import DriverSerializer, VehicleSerializer, ShipmentSerializer, ShipmentCreateSerializer, TrackingUpdateSerializer, SupplierDeliverySerializer, DeliveryUpdateSerializer
import joblib
import pandas as pd
import os
from django.conf import settings

class DriverViewSet(viewsets.ModelViewSet):
    queryset = Driver.objects.all()
    serializer_class = DriverSerializer
    permission_classes = [IsAuthenticated]

class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all()
    serializer_class = VehicleSerializer
    permission_classes = [IsAuthenticated]

class ShipmentViewSet(viewsets.ModelViewSet):
    queryset = Shipment.objects.all()
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        if self.action == 'create':
            return ShipmentCreateSerializer
        return ShipmentSerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(tracking_number__icontains=search)
        return queryset
    
    def create(self, request, *args, **kwargs):
        print(f"Received shipment data: {request.data}")
        print(f"trackingNumber in data: {request.data.get('trackingNumber')}")
        return super().create(request, *args, **kwargs)
    
    @action(detail=True, methods=['patch'])
    def update_status(self, request, pk=None):
        shipment = self.get_object()
        status_value = request.data.get('status')
        location = request.data.get('location', shipment.current_location)
        
        shipment.status = status_value
        shipment.current_location = location
        
        # Update progress based on status
        progress_map = {
            'CREATED': 0,
            'DISPATCHED': 25,
            'IN_TRANSIT': 50,
            'OUT_FOR_DELIVERY': 75,
            'DELIVERED': 100,
            'CANCELLED': 0
        }
        shipment.progress = progress_map.get(status_value, 0)
        shipment.save()
        
        # Create tracking update
        TrackingUpdate.objects.create(
            shipment=shipment,
            status=status_value,
            location=location,
            message=f'Shipment status updated to {status_value}'
        )
        
        return Response(ShipmentSerializer(shipment).data)
    
    @action(detail=True, methods=['get'])
    def tracking(self, request, pk=None):
        shipment = self.get_object()
        updates = shipment.tracking_updates.all()
        return Response(TrackingUpdateSerializer(updates, many=True).data)
    
    @action(detail=False, methods=['post'])
    def predict_eta(self, request):
        origin = request.data.get('origin', 'Kigali')
        destination = request.data.get('destination', 'Kampala')
        vehicle_type = request.data.get('vehicle_type', 'truck')
        priority = request.data.get('priority', 'normal')
        
        try:
            # Load ML models
            model_path = os.path.join(settings.BASE_DIR, 'ml', 'models', 'kigali_route_models')
            time_model = joblib.load(os.path.join(model_path, 'delivery_time_model.pkl'))
            cost_model = joblib.load(os.path.join(model_path, 'delivery_cost_model.pkl'))
            
            # Prepare features
            vehicle_mapping = {'truck': 1, 'van': 2, 'cold-truck': 3}
            priority_mapping = {'normal': 1, 'urgent': 2, 'high-value': 3}
            
            # Real EAC road distances (km)
            distance_map = {
                'Kampala': 380,
                'Nairobi': 1100,
                'Dar es Salaam': 1200,
                'Mombasa': 1350,
                'Bujumbura': 340,
                'Juba': 850,
                'Goma': 162,
                'Musanze': 62,
                'Huye': 137,
                'Rubavu': 160,
                'Entebbe': 420,
                'Jinja': 450,
                'Mbarara': 280,
                'Kisumu': 780,
                'Nakuru': 950,
                'Dodoma': 980,
                'Arusha': 650,
                'Mwanza': 520,
                'Bukavu': 180
            }
            
            distance = distance_map.get(destination, 500)
            
            features = pd.DataFrame({
                'distance_km': [distance],
                'vehicle_type': [vehicle_mapping.get(vehicle_type, 1)],
                'priority': [priority_mapping.get(priority, 1)],
                'traffic_factor': [0.7],
                'weather_factor': [1.0]
            })
            
            estimated_hours = time_model.predict(features)[0]
            estimated_cost = cost_model.predict(features)[0]
            
            # Cross-border factors
            cross_border_countries = {
                'Kampala': 'Uganda', 'Entebbe': 'Uganda', 'Jinja': 'Uganda', 'Mbarara': 'Uganda',
                'Nairobi': 'Kenya', 'Mombasa': 'Kenya', 'Kisumu': 'Kenya', 'Nakuru': 'Kenya',
                'Dar es Salaam': 'Tanzania', 'Dodoma': 'Tanzania', 'Arusha': 'Tanzania', 'Mwanza': 'Tanzania',
                'Bujumbura': 'Burundi',
                'Juba': 'South Sudan',
                'Goma': 'DRC',
                'Bukavu': 'DRC'
            }
            
            dest_country = cross_border_countries.get(destination, 'Rwanda')
            is_cross_border = dest_country != 'Rwanda'
            
            border_delays = {
                'Uganda': 3, 'Kenya': 4, 'Tanzania': 5, 'Burundi': 2, 'South Sudan': 6, 'DRC': 4
            }
            customs_costs = {
                'Uganda': 50, 'Kenya': 75, 'Tanzania': 100, 'Burundi': 40, 'South Sudan': 120, 'DRC': 80
            }
            
            border_delay = border_delays.get(dest_country, 0) if is_cross_border else 0
            customs_cost = customs_costs.get(dest_country, 0) if is_cross_border else 0
            
            # Adjust time and cost for cross-border
            estimated_hours += border_delay
            estimated_cost += customs_cost
            
            return Response({
                'estimated_hours': round(estimated_hours, 1),
                'estimated_cost': round(estimated_cost, 2),
                'distance_km': round(distance, 0),
                'confidence': 95,
                'destination_country': dest_country,
                'cross_border_delay': border_delay,
                'customs_cost': customs_cost
            })
            
        except Exception as e:
            # Real EAC road distances (km) - fallback
            distance_map = {
                'Kampala': 380,
                'Nairobi': 1100,
                'Dar es Salaam': 1200,
                'Bujumbura': 340,
                'Juba': 850,
                'Goma': 162,
                'Musanze': 62,
                'Huye': 137,
                'Mbarara': 280,
                'Entebbe': 420
            }
            
            distance = distance_map.get(destination, 500)
            
            base_speed = 45
            vehicle_factors = {'truck': 1.0, 'van': 1.15, 'cold-truck': 0.9}
            priority_factors = {'normal': 1.0, 'urgent': 0.8, 'high-value': 1.1}
            
            speed_factor = vehicle_factors.get(vehicle_type, 1.0)
            priority_factor = priority_factors.get(priority, 1.0)
            
            estimated_hours = (distance / base_speed) * (1 / speed_factor) * priority_factor
            estimated_cost = distance * 0.8
            
            return Response({
                'estimated_hours': round(estimated_hours, 1),
                'estimated_cost': round(estimated_cost, 2),
                'distance_km': round(distance, 0),
                'confidence': 85
            })
    
    @action(detail=False, methods=['get'])
    def analytics(self, request):
        try:
            from retailer.models import RetailerOrder
        except ImportError:
            RetailerOrder = None
        
        if not RetailerOrder:
            return Response({'error': 'RetailerOrder model not available'}, status=400)
        
        # Get all retailer orders
        all_orders = RetailerOrder.objects.all()
        
        # Total shipments (orders with shipments created)
        total_shipments = all_orders.filter(status__in=['PROCESSING', 'SHIPPED', 'DELIVERED']).count()
        
        # Status breakdown from orders
        status_breakdown = dict(
            all_orders.values('status')
            .annotate(count=Count('status'))
            .values_list('status', 'count')
        )
        
        # Average delivery time from AI estimates
        orders_with_estimates = all_orders.filter(ai_estimated_delivery_hours__isnull=False)
        avg_delivery_time = orders_with_estimates.aggregate(
            avg_hours=Avg('ai_estimated_delivery_hours')
        )['avg_hours'] or 0
        
        # Supplier deliveries analysis
        from .models import SupplierDelivery
        completed_deliveries = SupplierDelivery.objects.filter(status__in=['DELIVERED', 'WELL_DONE'])
        on_time_deliveries = completed_deliveries.filter(
            actual_delivery_date__lte=F('expected_delivery_date')
        ).count() if completed_deliveries.exists() else 0
        on_time_rate = round((on_time_deliveries / completed_deliveries.count()) * 100, 1) if completed_deliveries.count() > 0 else 0
        
        # Delayed deliveries
        delayed_deliveries = SupplierDelivery.objects.filter(
            status='IN_TRANSIT',
            expected_delivery_date__lt=timezone.now()
        ).count()
        
        # Top routes from orders
        route_data = all_orders.values('shipping_address').annotate(
            count=Count('id')
        ).order_by('-count')[:5]
        
        # Vehicle utilization from orders
        vehicle_usage = all_orders.filter(vehicle_type__isnull=False).values('vehicle_type').annotate(
            count=Count('id')
        ).order_by('-count')
        
        return Response({
            'totalShipments': total_shipments,
            'statusBreakdown': status_breakdown,
            'averageDeliveryTimeHours': round(avg_delivery_time, 1),
            'onTimeDeliveryRate': on_time_rate,
            'delayedShipments': delayed_deliveries,
            'topRoutes': list(route_data),
            'vehicleUtilization': list(vehicle_usage),
            'completedDeliveries': completed_deliveries.count(),
            'onTimeDeliveries': on_time_deliveries
        })

class SupplierDeliveryViewSet(viewsets.ModelViewSet):
    queryset = SupplierDelivery.objects.all().order_by('-created_at')
    serializer_class = SupplierDeliverySerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = super().get_queryset()
        status_filter = self.request.query_params.get('status')
        priority_filter = self.request.query_params.get('priority')
        supplier_filter = self.request.query_params.get('supplier')
        search = self.request.query_params.get('search')
        
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if priority_filter:
            queryset = queryset.filter(priority=priority_filter)
        if supplier_filter:
            queryset = queryset.filter(supplier_name__icontains=supplier_filter)
        if search:
            queryset = queryset.filter(tracking_number__icontains=search)
            
        return queryset
    
    @action(detail=False, methods=['get'])
    def real_time_monitoring(self, request):
        """Get real-time monitoring dashboard data from orders and shipments"""
        try:
            from inventory.models import Order
        except ImportError:
            Order = None
        
        now = timezone.now()
        today = now.date()
        
        # Get orders that need monitoring (PROCESSING, SHIPPED)
        if Order:
            active_orders = Order.objects.filter(
                status__in=['PROCESSING', 'SHIPPED']
            ).select_related('product')
        else:
            active_orders = []
        
        # Get active shipments
        active_shipments = Shipment.objects.filter(
            status__in=['CREATED', 'DISPATCHED', 'IN_TRANSIT']
        )
        
        # Calculate metrics from orders
        active_orders_count = len(active_orders) if not Order else active_orders.count()
        total_active = active_orders_count + active_shipments.count()
        
        # Delayed orders (older than 3 days without delivery)
        if Order and active_orders:
            delayed_orders = active_orders.filter(
                order_date__lt=now - timedelta(days=3)
            )
            delayed = delayed_orders.count()
        else:
            delayed = 0
        
        # Critical orders (high value or urgent)
        if Order and active_orders:
            critical_orders = active_orders.filter(status='SHIPPED')
            critical = critical_orders.count()
        else:
            critical = 0
        
        # In transit from shipments
        in_transit = active_shipments.filter(status='IN_TRANSIT').count()
        
        # Expected today (orders created today)
        if Order and active_orders:
            expected_today = active_orders.filter(order_date__date=today).count()
        else:
            expected_today = 0
        
        # Temperature controlled (wine orders)
        if Order and active_orders:
            temp_controlled = active_orders.filter(
                product__name__icontains='wine'
            ).count()
        else:
            temp_controlled = 0
        
        # Create delivery data from orders
        delivery_data = []
        
        for order in (active_orders[:10] if Order and active_orders else []):
            days_since_order = (now - order.order_date).days
            is_delayed = days_since_order > 2
            
            total_amount = float(order.product.unit_price) * order.quantity if order.product else order.quantity * 50
            delivery_data.append({
                'id': order.id,
                'tracking_number': f'ORD{order.id:06d}',
                'supplier_name': 'Vinic AI Winery',
                'order_details': {
                    'id': order.id,
                    'total_amount': float(total_amount)
                },
                'status': 'IN_TRANSIT' if order.status == 'SHIPPED' else 'DISPATCHED',
                'priority': 'critical' if total_amount > 1000 else 'medium',
                'expected_delivery_date': (order.order_date + timedelta(days=2)).isoformat(),
                'current_location': order.shipping_address.split(',')[0] if order.shipping_address else 'Processing',
                'temperature_controlled': order.product and 'wine' in order.product.name.lower(),
                'is_delayed': is_delayed,
                'delay_hours': max(0, days_since_order - 2) * 24
            })
        
        # Add shipment data
        for shipment in active_shipments[:5]:
            days_since_created = (now - shipment.created_at).days
            is_delayed = shipment.progress < 50 and days_since_created > 1
            
            delivery_data.append({
                'id': shipment.id,
                'tracking_number': shipment.tracking_number,
                'supplier_name': 'Vinic AI Distribution',
                'order_details': {
                    'id': shipment.order_id,
                    'total_amount': 500.0
                },
                'status': shipment.status,
                'priority': 'high' if getattr(shipment, 'priority', 'normal') == 'urgent' else 'medium',
                'expected_delivery_date': shipment.estimated_arrival.isoformat() if shipment.estimated_arrival else now.isoformat(),
                'current_location': shipment.current_location or 'In Transit',
                'temperature_controlled': shipment.vehicle_type == 'cold-truck',
                'is_delayed': is_delayed,
                'delay_hours': max(0, days_since_created - 1) * 12
            })
        
        # Filter critical and delayed
        critical_deliveries = [d for d in delivery_data if d['priority'] == 'critical'][:5]
        delayed_deliveries = [d for d in delivery_data if d['is_delayed']][:5]
        
        return Response({
            'summary': {
                'total_active': total_active,
                'delayed': delayed,
                'critical': critical,
                'in_transit': in_transit,
                'expected_today': expected_today,
                'temperature_controlled': temp_controlled
            },
            'active_deliveries': delivery_data,
            'delayed_deliveries': delayed_deliveries,
            'critical_deliveries': critical_deliveries
        })
    
    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        """Update delivery status with tracking information"""
        delivery = self.get_object()
        status_value = request.data.get('status')
        location = request.data.get('location', delivery.current_location)
        message = request.data.get('message', f'Status updated to {status_value}')
        temperature = request.data.get('temperature')
        humidity = request.data.get('humidity')
        
        # Update delivery
        delivery.status = status_value
        delivery.current_location = location
        
        if status_value == 'DELIVERED':
            delivery.actual_delivery_date = timezone.now()
        elif status_value == 'DELAYED':
            delivery.delay_reason = request.data.get('delay_reason', '')
        elif status_value == 'WELL_DONE':
            completion_time = request.data.get('completion_time')
            if completion_time:
                delivery.completion_time = completion_time
                # Calculate time difference if AI tracking data exists
                if delivery.ai_estimated_hours and delivery.shipment_created_at:
                    completed = timezone.datetime.fromisoformat(completion_time.replace('Z', '+00:00'))
                    if timezone.is_naive(completed):
                        completed = timezone.make_aware(completed)
                    actual_hours = (completed - delivery.shipment_created_at).total_seconds() / 3600
                    delivery.time_difference_hours = actual_hours - delivery.ai_estimated_hours
        
        delivery.save()
        
        # Create delivery update
        DeliveryUpdate.objects.create(
            delivery=delivery,
            status=status_value,
            location=location,
            message=message,
            temperature=temperature,
            humidity=humidity,
            created_by=request.user
        )
        
        return Response(SupplierDeliverySerializer(delivery).data)
    
    @action(detail=False, methods=['post'])
    def create_from_order(self, request):
        """Create supplier delivery from order"""
        from inventory.models import Order
        from datetime import datetime
        
        order_id = request.data.get('order_id')
        supplier_name = request.data.get('supplier_name')
        expected_delivery_date = request.data.get('expected_delivery_date')
        priority = request.data.get('priority', 'medium')
        temperature_controlled = request.data.get('temperature_controlled', False)
        
        try:
            order = Order.objects.get(id=order_id)
            
            # Generate tracking number
            import random
            import string
            tracking_number = 'SD' + ''.join(random.choices(string.digits, k=8))
            
            # Calculate AI tracking fields
            now = timezone.now()
            if isinstance(expected_delivery_date, str):
                expected_date = timezone.datetime.fromisoformat(expected_delivery_date.replace('Z', '+00:00'))
                if timezone.is_naive(expected_date):
                    expected_date = timezone.make_aware(expected_date)
            else:
                expected_date = expected_delivery_date
                if timezone.is_naive(expected_date):
                    expected_date = timezone.make_aware(expected_date)
            ai_estimated_hours = (expected_date - now).total_seconds() / 3600
            
            # Set current location to destination from order
            current_location = order.shipping_address.split(',')[0] if order.shipping_address else 'Customer Location'
            
            delivery = SupplierDelivery.objects.create(
                order=order,
                supplier_name=supplier_name,
                tracking_number=tracking_number,
                expected_delivery_date=expected_delivery_date,
                priority=priority,
                temperature_controlled=temperature_controlled,
                status='IN_TRANSIT',
                current_location=current_location,
                ai_estimated_hours=ai_estimated_hours,
                shipment_created_at=now,
                ai_deadline=expected_date
            )
            
            # Create initial update with actual destination
            destination_location = order.shipping_address.split(',')[0] if order.shipping_address else 'Customer Location'
            DeliveryUpdate.objects.create(
                delivery=delivery,
                status='IN_TRANSIT',
                location=destination_location,
                message=f'Delivery created for order #{order.id} - {destination_location}',
                created_by=request.user
            )
            
            return Response(
                SupplierDeliverySerializer(delivery).data,
                status=status.HTTP_201_CREATED
            )
            
        except Order.DoesNotExist:
            return Response(
                {'error': 'Order not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=False, methods=['get'])
    def analytics(self, request):
        """Get supplier delivery analytics"""
        now = timezone.now()
        
        # All deliveries
        all_deliveries = SupplierDelivery.objects.all()
        
        # Status breakdown
        status_breakdown = dict(
            all_deliveries.values('status')
            .annotate(count=Count('status'))
            .values_list('status', 'count')
        )
        
        # On-time delivery rate
        delivered = all_deliveries.filter(status__in=['DELIVERED', 'WELL_DONE'])
        on_time = delivered.filter(
            actual_delivery_date__lte=F('expected_delivery_date')
        ).count()
        on_time_rate = (on_time / delivered.count() * 100) if delivered.count() > 0 else 0
        
        # Average delay for delayed deliveries
        delayed = all_deliveries.filter(is_delayed=True)
        avg_delay_hours = 0
        if delayed.exists():
            total_delay = sum(d.delay_hours for d in delayed)
            avg_delay_hours = total_delay / delayed.count()
        
        return Response({
            'total_deliveries': all_deliveries.count(),
            'status_breakdown': status_breakdown,
            'on_time_delivery_rate': round(on_time_rate, 1),
            'average_delay_hours': round(avg_delay_hours, 1)
        })