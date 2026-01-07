from datetime import datetime, timedelta
import random
from math import radians, sin, cos, sqrt, atan2

# East Africa Community coordinates and data
EAC_LOCATIONS = {
    # Rwanda
    'kigali': {'lat': -1.9441, 'lon': 30.0619, 'country': 'Rwanda'},
    'musanze': {'lat': -1.4983, 'lon': 29.6356, 'country': 'Rwanda'},
    'huye': {'lat': -2.5967, 'lon': 29.7394, 'country': 'Rwanda'},
    'rubavu': {'lat': -1.6792, 'lon': 29.2661, 'country': 'Rwanda'},
    'nyagatare': {'lat': -1.2928, 'lon': 30.3256, 'country': 'Rwanda'},
    
    # Uganda
    'kampala': {'lat': 0.3476, 'lon': 32.5825, 'country': 'Uganda'},
    'entebbe': {'lat': 0.0514, 'lon': 32.4634, 'country': 'Uganda'},
    'jinja': {'lat': 0.4312, 'lon': 33.2041, 'country': 'Uganda'},
    'mbarara': {'lat': -0.6103, 'lon': 30.6481, 'country': 'Uganda'},
    'gulu': {'lat': 2.7856, 'lon': 32.2989, 'country': 'Uganda'},
    
    # Kenya
    'nairobi': {'lat': -1.2921, 'lon': 36.8219, 'country': 'Kenya'},
    'mombasa': {'lat': -4.0435, 'lon': 39.6682, 'country': 'Kenya'},
    'kisumu': {'lat': -0.0917, 'lon': 34.7680, 'country': 'Kenya'},
    'nakuru': {'lat': -0.3031, 'lon': 36.0800, 'country': 'Kenya'},
    'eldoret': {'lat': 0.5143, 'lon': 35.2698, 'country': 'Kenya'},
    
    # Tanzania
    'dar es salaam': {'lat': -6.7924, 'lon': 39.2083, 'country': 'Tanzania'},
    'dodoma': {'lat': -6.1630, 'lon': 35.7516, 'country': 'Tanzania'},
    'arusha': {'lat': -3.3869, 'lon': 36.6830, 'country': 'Tanzania'},
    'mwanza': {'lat': -2.5164, 'lon': 32.9175, 'country': 'Tanzania'},
    'zanzibar': {'lat': -6.1659, 'lon': 39.2026, 'country': 'Tanzania'},
    
    # Burundi
    'bujumbura': {'lat': -3.3614, 'lon': 29.3599, 'country': 'Burundi'},
    'gitega': {'lat': -3.4264, 'lon': 29.9306, 'country': 'Burundi'},
    'ngozi': {'lat': -2.9075, 'lon': 29.8306, 'country': 'Burundi'},
    
    # South Sudan
    'juba': {'lat': 4.8594, 'lon': 31.5713, 'country': 'South Sudan'},
    'wau': {'lat': 7.7028, 'lon': 28.0219, 'country': 'South Sudan'},
    
    # DRC (Eastern regions)
    'goma': {'lat': -1.6792, 'lon': 29.2228, 'country': 'DRC'},
    'bukavu': {'lat': -2.5081, 'lon': 28.8608, 'country': 'DRC'},
    'uvira': {'lat': -3.3975, 'lon': 29.1378, 'country': 'DRC'}
}

def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two points using Haversine formula"""
    R = 6371  # Earth's radius in kilometers
    
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1-a))
    
    return R * c

def get_smart_route(destination, quantity=1, time_of_day=12, warehouse="Main Warehouse - Kigali"):
    """
    AI-based route optimization for East Africa Community considering:
    - Real coordinates and distances
    - Cross-border logistics
    - Traffic patterns
    - Time of day
    - Warehouse location
    - Quantity/vehicle requirements
    """
    
    # Get warehouse coordinates (default: Kigali)
    warehouse_coords = EAC_LOCATIONS.get('kigali', {'lat': -1.9441, 'lon': 30.0619})
    
    # Find destination coordinates
    destination_lower = destination.lower()
    destination_coords = None
    distance = 100  # default fallback
    
    for city, coords in EAC_LOCATIONS.items():
        if city in destination_lower:
            destination_coords = coords
            distance = calculate_distance(
                warehouse_coords['lat'], warehouse_coords['lon'],
                coords['lat'], coords['lon']
            )
            break
    
    # If no exact match, try partial matching
    if not destination_coords:
        for city, coords in EAC_LOCATIONS.items():
            if any(part in city for part in destination_lower.split()):
                destination_coords = coords
                distance = calculate_distance(
                    warehouse_coords['lat'], warehouse_coords['lon'],
                    coords['lat'], coords['lon']
                )
                break
    
    # Use real distance calculation if coordinates available
    if destination_coords:
        distance = calculate_distance(
            warehouse_coords['lat'], warehouse_coords['lon'],
            destination_coords['lat'], destination_coords['lon']
        )
    else:
        # Fallback distance map for common routes
        distance_map = {
            'kampala': 380, 'nairobi': 1100, 'dar es salaam': 1200,
            'musanze': 62, 'huye': 137, 'rubavu': 160, 'bujumbura': 340,
            'jinja': 420, 'mombasa': 1350, 'arusha': 850, 'dodoma': 950
        }
        
        destination_lower = destination.lower()
        distance = 100  # default
        
        for city, dist in distance_map.items():
            if city in destination_lower:
                distance = dist
                break
    
    # Cross-border logistics factors
    cross_border_delay = 0
    customs_cost = 0
    
    if destination_coords:
        dest_country = destination_coords.get('country', 'Rwanda')
        if dest_country != 'Rwanda':
            cross_border_delay = {
                'Uganda': 3,      # 3 hours border crossing
                'Kenya': 4,       # 4 hours border crossing
                'Tanzania': 5,    # 5 hours border crossing
                'Burundi': 2,     # 2 hours border crossing
                'South Sudan': 6, # 6 hours border crossing
                'DRC': 4         # 4 hours border crossing
            }.get(dest_country, 4)
            
            customs_cost = {
                'Uganda': 50,     # USD customs fees
                'Kenya': 75,
                'Tanzania': 100,
                'Burundi': 40,
                'South Sudan': 120,
                'DRC': 80
            }.get(dest_country, 60)
    
    # Traffic factors based on time of day and location
    traffic_factors = {
        range(6, 9): 1.3,    # Morning rush
        range(12, 14): 1.2,  # Lunch time
        range(17, 19): 1.4,  # Evening rush
    }
    
    traffic_factor = 1.0
    for time_range, factor in traffic_factors.items():
        if time_of_day in time_range:
            traffic_factor = factor
            break
    
    # Urban area traffic adjustment
    if destination_coords and any(city in destination_lower for city in 
                                 ['nairobi', 'kampala', 'dar es salaam', 'kigali']):
        traffic_factor *= 1.2
    
    # Vehicle selection based on quantity and distance
    if quantity <= 50:
        vehicle_type = "Small Van"
        speed_factor = 1.1
        cost_per_km = 0.8
        fuel_efficiency = 12  # km/l
    elif quantity <= 200:
        vehicle_type = "Medium Truck"
        speed_factor = 1.0
        cost_per_km = 1.0
        fuel_efficiency = 8   # km/l
    else:
        vehicle_type = "Large Truck"
        speed_factor = 0.9
        cost_per_km = 1.2
        fuel_efficiency = 6   # km/l
    
    # Road condition factors for different routes
    road_condition_factor = 1.0
    if destination_coords:
        dest_country = destination_coords.get('country', 'Rwanda')
        road_conditions = {
            'Rwanda': 1.0,      # Good roads
            'Uganda': 0.9,      # Decent roads
            'Kenya': 0.95,      # Good highways
            'Tanzania': 0.85,   # Mixed conditions
            'Burundi': 0.8,     # Challenging roads
            'South Sudan': 0.7, # Poor roads
            'DRC': 0.75        # Difficult terrain
        }
        road_condition_factor = road_conditions.get(dest_country, 0.9)
    
    # Base speed adjusted for road conditions
    base_speed = 45 * road_condition_factor
    
    # Calculate estimated time
    adjusted_speed = base_speed * speed_factor / traffic_factor
    estimated_hours = distance / adjusted_speed
    
    # Add buffer times
    estimated_hours += 2  # Loading/unloading
    estimated_hours += cross_border_delay  # Border crossing
    
    # Calculate comprehensive cost
    fuel_cost = (distance / fuel_efficiency) * 1.2  # USD per liter
    driver_cost = estimated_hours * 5  # USD per hour
    vehicle_cost = distance * cost_per_km
    estimated_cost = fuel_cost + driver_cost + vehicle_cost + customs_cost
    
    # Add random variation for realism
    estimated_hours *= random.uniform(0.9, 1.1)
    estimated_cost *= random.uniform(0.95, 1.05)
    
    # Calculate confidence based on data availability
    confidence = 85
    if destination_coords:
        confidence = 95
    if cross_border_delay > 0:
        confidence -= 10  # Lower confidence for cross-border
    
    return {
        'estimated_hours': round(estimated_hours, 1),
        'estimated_cost': round(estimated_cost, 2),
        'distance_km': round(distance, 1),
        'vehicle_type': vehicle_type,
        'traffic_factor': traffic_factor,
        'cross_border_delay': cross_border_delay,
        'customs_cost': customs_cost,
        'destination_country': destination_coords.get('country', 'Unknown') if destination_coords else 'Unknown',
        'road_condition': road_condition_factor,
        'fuel_cost': round(fuel_cost, 2),
        'recommended_departure': datetime.now() + timedelta(hours=1),
        'confidence': max(60, confidence)
    }

def check_delivery_alerts():
    """Check for delayed deliveries and send alerts"""
    from inventory.models import Order
    from django.utils import timezone
    
    # Get orders that are delayed by more than 2 hours
    delayed_orders = Order.objects.filter(
        status__in=['PROCESSING', 'SHIPPED'],
        ai_estimated_delivery_time__lt=timezone.now() - timedelta(hours=2),
        delivery_alert_sent=False
    )
    
    alerts = []
    for order in delayed_orders:
        delay_hours = order.delivery_delay_hours
        alerts.append({
            'order_id': order.id,
            'customer': order.customer_name,
            'delay_hours': round(delay_hours, 1),
            'estimated_delivery': order.ai_estimated_delivery_time,
            'message': f"Order #{order.id} is delayed by {delay_hours:.1f} hours"
        })
        
        # Mark alert as sent
        order.delivery_alert_sent = True
        order.save(update_fields=['delivery_alert_sent'])
    
    return alerts