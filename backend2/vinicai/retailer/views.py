from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db.models import Sum, Count
from .models import RetailerOrder
from inventory.models import WineProduct
try:
    from logistics.models import Shipment
except ImportError:
    Shipment = None
from inventory.serializers import WineProductSerializer
from inventory.utils.route_optimizer import get_smart_route
from django.utils import timezone
import uuid

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_overview(request):
    """Get retailer dashboard overview data"""
    try:
        user = request.user
        
        # Calculate metrics safely
        total_orders = RetailerOrder.objects.filter(retailer=user).count()
        pending_orders = RetailerOrder.objects.filter(retailer=user, status='PENDING').count()
        
        # Calculate total spent from orders
        total_spent = 0.0
        for order in RetailerOrder.objects.filter(retailer=user):
            if order.product:
                total_spent += float(order.product.unit_price) * order.quantity
        
        # Count active shipments (PROCESSING, SHIPPED orders)
        active_shipments = RetailerOrder.objects.filter(
            retailer=user, 
            status__in=['PROCESSING', 'SHIPPED']
        ).count()
        
        return Response({
            'total_orders': total_orders,
            'pending_orders': pending_orders,
            'total_spent': round(total_spent, 2),
            'active_shipments': active_shipments
        })
    except Exception as e:
        return Response({'error': str(e)}, status=500)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def wine_catalog(request):
    """Get available wine products for retailers"""
    products = WineProduct.objects.filter(quantity__gt=0).order_by('name')
    serializer = WineProductSerializer(products, many=True)
    return Response(serializer.data)

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def orders(request):
    """Get retailer orders or create new order"""
    if request.method == 'GET':
        orders = RetailerOrder.objects.filter(retailer=request.user).order_by('-order_date')
        orders_data = []
        for order in orders:
            orders_data.append({
                'id': order.id,
                'product_name': order.product.name,
                'quantity': order.quantity,
                'customer_name': order.customer_name,
                'customer_email': order.customer_email,
                'shipping_address': order.shipping_address,
                'status': order.status,
                'order_date': order.order_date,
                'ai_estimated_delivery_hours': order.ai_estimated_delivery_hours,
                'estimated_delivery_cost': float(order.estimated_delivery_cost or 0),
                'vehicle_type': order.vehicle_type
            })
        return Response(orders_data)
    
    elif request.method == 'POST':
        # Extract data from request
        product_id = request.data.get('product')
        quantity = request.data.get('quantity')
        customer_name = request.data.get('customer_name')
        customer_email = request.data.get('customer_email')
        customer_phone = request.data.get('customer_phone', '')
        shipping_address = request.data.get('shipping_address')
        notes = request.data.get('notes', '')
        
        # Validate required fields
        if not all([product_id, quantity, customer_name, customer_email, shipping_address]):
            return Response({'error': 'Missing required fields'}, status=400)
        
        try:
            product = WineProduct.objects.get(id=product_id)
        except WineProduct.DoesNotExist:
            return Response({'error': 'Product not found'}, status=400)
        
        # Check stock availability
        if int(quantity) > product.quantity:
            return Response({'error': 'Insufficient stock available'}, status=400)
        
        # Deduct stock from product
        product.quantity -= int(quantity)
        product.save()
        
        # Create order
        order = RetailerOrder.objects.create(
            retailer=request.user,
            product=product,
            quantity=int(quantity),
            customer_name=customer_name,
            customer_email=customer_email,
            customer_phone=customer_phone,
            shipping_address=shipping_address,
            notes=notes
        )
        
        # Get smart route optimization
        try:
            route_data = get_smart_route(
                destination=shipping_address,
                quantity=int(quantity),
                time_of_day=timezone.now().hour
            )
            
            # Remove datetime objects from route_data before storing in JSON field
            safe_route_data = {k: v for k, v in route_data.items() if not hasattr(v, 'isoformat')}
            order.optimized_route = safe_route_data
            order.ai_estimated_delivery_hours = route_data.get('estimated_hours', 48)
            order.estimated_delivery_cost = route_data.get('estimated_cost', 0)
            order.vehicle_type = route_data.get('vehicle_type', 'Medium Truck')
            order.ai_estimated_delivery_time = timezone.now() + timezone.timedelta(hours=order.ai_estimated_delivery_hours)
            order.save()
            
        except Exception as e:
            # Route optimization failed, use defaults
            order.ai_estimated_delivery_hours = 48
            order.ai_estimated_delivery_time = timezone.now() + timezone.timedelta(hours=48)
            order.save()
        
        # Create logistics shipment and supplier delivery for monitoring
        try:
            from logistics.models import Shipment, SupplierDelivery
            shipment = Shipment.objects.create(
                order_id=order.id,
                tracking_number=f'TRK{order.id:06d}',
                destination_address=shipping_address,
                vehicle_type=order.vehicle_type or 'Medium Truck',
                status='CREATED',
                estimated_arrival=order.ai_estimated_delivery_time
            )
            
            # Create supplier delivery record
            SupplierDelivery.objects.create(
                order_id=order.id,
                supplier_name='VinicAI Winery',
                tracking_number=f'TRK{order.id:06d}',
                expected_delivery_date=order.ai_estimated_delivery_time or timezone.now() + timezone.timedelta(hours=48),
                status='DISPATCHED',
                priority='normal',
                temperature_controlled=order.vehicle_type == 'Cold Truck'
            )
        except Exception as e:
            print(f'Failed to create shipment/delivery: {e}')
        
        return Response({
            'message': 'Order created successfully',
            'order_id': order.id,
            'estimated_delivery_time': order.ai_estimated_delivery_hours,
            'estimated_delivery_cost': float(order.estimated_delivery_cost or 0),
            'vehicle_type': order.vehicle_type
        }, status=201)

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_order_status(request, order_id):
    """Update order status"""
    try:
        order = RetailerOrder.objects.get(id=order_id, retailer=request.user)
        new_status = request.data.get('status')
        
        if new_status not in ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']:
            return Response({'error': 'Invalid status'}, status=400)
        
        order.status = new_status
        order.save()
        
        return Response({'message': f'Order status updated to {new_status}'})
    except RetailerOrder.DoesNotExist:
        return Response({'error': 'Order not found'}, status=404)
    except Exception as e:
        return Response({'error': str(e)}, status=500)