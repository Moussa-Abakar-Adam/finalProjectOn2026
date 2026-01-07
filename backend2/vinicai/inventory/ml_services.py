import os
import pandas as pd
import numpy as np
from ortools.constraint_solver import routing_enums_pb2
from ortools.constraint_solver import pywrapcp
from datetime import date, datetime
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import joblib
from django.conf import settings
import logging

logger = logging.getLogger(__name__)

_MODELS = {}

def get_region_specific_model(region):
    """Get the appropriate model for a specific region"""
    model_path = os.path.join(
        settings.ML_MODELS_DIR, 
        f'{region.lower()}_route_models'
    )
    
    if os.path.exists(model_path):
        try:
            time_model = joblib.load(os.path.join(model_path, 'delivery_time_model.pkl'))
            cost_model = joblib.load(os.path.join(model_path, 'delivery_cost_model.pkl'))
            return time_model, cost_model
        except:
            pass
    
    # Fallback to default model if region-specific model doesn't exist
    default_path = os.path.join(settings.ML_MODELS_DIR, 'default_route_models')
    time_model = joblib.load(os.path.join(default_path, 'delivery_time_model.pkl'))
    cost_model = joblib.load(os.path.join(default_path, 'delivery_cost_model.pkl'))
    return time_model, cost_model

def predict_delivery_by_region(distance_km, vehicle_type, time_of_day, 
                              road_conditions=1, traffic_level=0.5, region='Kigali'):
    """Predict delivery metrics for a specific region"""
    time_model, cost_model = get_region_specific_model(region)
    
    # Create feature array
    features = np.array([[distance_km, vehicle_type, time_of_day, 
                         road_conditions, traffic_level]])
    
    # Make predictions
    predicted_time = time_model.predict(features)[0]
    predicted_cost = cost_model.predict(features)[0]
    
    return predicted_time, predicted_cost

def train_route_model(region='default'):
    """
    Train a model to predict delivery time and cost based on historical data
    """
    # Load sample data (in a real scenario, this would come from your database)
    sample_data = {
        'distance_km': [50, 100, 75, 120, 200, 35, 85, 150, 95, 60],
        'vehicle_type': [0, 1, 0, 1, 2, 0, 1, 2, 0, 1],  # 0=Small, 1=Medium, 2=Large
        'time_of_day': [0, 1, 2, 1, 0, 2, 1, 0, 2, 1],  # 0=Morning, 1=Afternoon, 2=Evening
        'road_conditions': [1, 1, 0, 2, 1, 0, 1, 2, 1, 1],  # 0=Good, 1=Average, 2=Poor
        'traffic_level': [0.3, 0.7, 0.2, 0.8, 0.5, 0.1, 0.6, 0.9, 0.4, 0.5],  # 0-1 scale
        'delivery_time_hours': [1.5, 2.5, 2.0, 3.0, 4.5, 1.0, 2.0, 3.5, 2.2, 1.8],
        'cost': [75, 150, 110, 180, 300, 50, 120, 250, 130, 90]
    }
    
    df = pd.DataFrame(sample_data)
    
    # Features and targets - include all features
    X = df[['distance_km', 'vehicle_type', 'time_of_day', 'road_conditions', 'traffic_level']]
    y_time = df['delivery_time_hours']
    y_cost = df['cost']
    
    # Split data
    X_train, X_test, y_time_train, y_time_test = train_test_split(X, y_time, test_size=0.2, random_state=42)
    X_train, X_test, y_cost_train, y_cost_test = train_test_split(X, y_cost, test_size=0.2, random_state=42)
    
    # Train delivery time model
    time_model = RandomForestRegressor(n_estimators=100, random_state=42)
    time_model.fit(X_train, y_time_train)
    time_pred = time_model.predict(X_test)
    time_mae = mean_absolute_error(y_time_test, time_pred)
    
    # Train cost model
    cost_model = RandomForestRegressor(n_estimators=100, random_state=42)
    cost_model.fit(X_train, y_cost_train)
    cost_pred = cost_model.predict(X_test)
    cost_mae = mean_absolute_error(y_cost_test, cost_pred)
    
    # Save models
    model_path = os.path.join(settings.ML_MODELS_DIR, f'{region}_route_models')
    os.makedirs(model_path, exist_ok=True)
    
    joblib.dump(time_model, os.path.join(model_path, 'delivery_time_model.pkl'))
    joblib.dump(cost_model, os.path.join(model_path, 'delivery_cost_model.pkl'))
    
    # Save feature names for later use
    joblib.dump(list(X.columns), os.path.join(model_path, 'feature_names.pkl'))
    
    logger.info(f"Route models trained for {region}. Time MAE: {time_mae:.2f}, Cost MAE: {cost_mae:.2f}")
    return time_mae, cost_mae

def load_model(model_name):
    """Safely load ML models with caching"""
    if model_name not in _MODELS:
        try:
            model_path = os.path.join(settings.ML_MODELS_DIR, f"{model_name}.pkl")
            if os.path.exists(model_path):
                _MODELS[model_name] = joblib.load(model_path)
                logger.info(f"Loaded {model_name} model successfully")
            else:
                logger.error(f"Model file not found: {model_path}")
                return None
        except Exception as e:
            logger.error(f"Error loading {model_name}: {str(e)}")
            return None
    return _MODELS[model_name]

def predict_stock_needs(material_type, supplier, unit_cost, expiration_date):
    """Predict optimal stock quantity for raw materials"""
    model = load_model('stock_predictor')
    if not model:
        # Enhanced fallback heuristic
        defaults = {
            'grapes': 1000, 'yeast': 200, 'oak chips': 500, 
            'additives': 100, 'bottles': 2000, 'corks': 1500,
            'labels': 3000, 'packaging': 1000
        }
        material_key = material_type.lower()
        return next((val for key, val in defaults.items() if key in material_key), 500)
    
    try:
        # Calculate days until expiry
        days_until_expiry = (expiration_date - date.today()).days if expiration_date else 365
        
        # Create feature vector
        features = pd.DataFrame([{
            'material_type': material_type,
            'supplier': supplier,
            'unit_cost': unit_cost,
            'days_until_expiry': days_until_expiry,
            'month': datetime.now().month,
            'day_of_week': datetime.now().weekday()
        }])
        
        # Generate prediction
        prediction = model.predict(features)[0]
        return max(0, float(prediction))
    except Exception as e:
        logger.error(f"Stock prediction error: {str(e)}")
        return 500  # Safe fallback value

def generate_sales_forecast(wine_type, vintage):
    """Predict sales demand for wine products"""
    model = load_model('sales_forecaster')
    if not model:
        # Enhanced fallback with seasonality
        today = date.today()
        month = today.month
        base = 100 if wine_type == 'RD' else 80
        # Increase demand during holiday season
        seasonal_factor = 1.5 if month in [11, 12] else 1.0
        return {'predicted_quantity': int(base * seasonal_factor)}
    
    try:
        # Prepare temporal features
        today = date.today()
        month = today.month
        quarter = (month-1)//3 + 1
        season = 'winter' if month in [12, 1, 2] else \
                 'spring' if month in [3, 4, 5] else \
                 'summer' if month in [6, 7, 8] else 'autumn'
        
        # Create feature set
        features = pd.DataFrame([{
            'wine_type': wine_type,
            'vintage': vintage,
            'current_year': today.year,
            'month': month,
            'quarter': quarter,
            'season': season
        }])
        
        # Generate prediction
        prediction = model.predict(features)[0]
        return {'predicted_quantity': max(0, round(prediction))}
    except Exception as e:
        logger.error(f"Sales forecast error: {str(e)}")
        return {'predicted_quantity': 100}

def create_data_model(orders, available_vehicles):
    """Create the data for the problem"""
    # Create a distance matrix (simplified for this example)
    # In a real implementation, you'd use actual coordinates and distance calculations
    num_locations = len(orders) + 1  # +1 for depot
    distance_matrix = create_distance_matrix(num_locations)
    
    data = {}
    data['distance_matrix'] = distance_matrix
    data['num_vehicles'] = len(available_vehicles)
    data['depot'] = 0  # Depot is at location 0
    
    # Vehicle capacities
    vehicle_capacities = {
        'small': 500,   # kg
        'medium': 1000, # kg
        'large': 2000   # kg
    }
    data['vehicle_capacities'] = [vehicle_capacities[v['type']] for v in available_vehicles]
    
    # Demands (0 for depot, order quantities for other locations)
    data['demands'] = [0] + [order['quantity'] for order in orders]
    
    return data

def create_distance_matrix(num_locations):
    """Create a sample distance matrix"""
    # In a real implementation, you'd calculate actual distances
    # between locations using coordinates and a distance API
    np.random.seed(42)
    matrix = np.random.randint(5, 100, size=(num_locations, num_locations))
    np.fill_diagonal(matrix, 0)  # Distance to self is 0
    return matrix.tolist()

def extract_solution(data, manager, routing, solution):
    """Extract the solution from OR-Tools"""
    routes = []
    total_distance = 0
    total_load = 0
    
    for vehicle_id in range(data['num_vehicles']):
        index = routing.Start(vehicle_id)
        route_distance = 0
        route_load = 0
        vehicle_route = []
        
        while not routing.IsEnd(index):
            node_index = manager.IndexToNode(index)
            route_load += data['demands'][node_index]
            previous_index = index
            index = solution.Value(routing.NextVar(index))
            route_distance += routing.GetArcCostForVehicle(
                previous_index, index, vehicle_id
            )
            if node_index != 0:  # Skip depot
                vehicle_route.append({
                    'order_id': node_index - 1,  # Adjust for depot
                    'location': node_index
                })
        
        if vehicle_route:  # Only add routes with orders
            # Predict time and cost for this route
            total_route_distance = route_distance / 1000  # Convert to km
            predicted_time, predicted_cost = predict_delivery_by_region(
                total_route_distance, 
                vehicle_id % 3,  # Simplified vehicle type
                1,  # Default time of day
                1,  # Default road conditions
                0.5  # Default traffic level
            )
            
            routes.append({
                'vehicle_id': vehicle_id,
                'vehicle_type': ['small', 'medium', 'large'][vehicle_id % 3],
                'orders': vehicle_route,
                'total_distance': total_route_distance,
                'estimated_time': predicted_time,
                'estimated_cost': predicted_cost,
                'total_load': route_load
            })
            
            total_distance += route_distance
            total_load += route_load
    
    return routes

def optimize_distribution_routes(orders, available_vehicles):
    """
    Implement proper route optimization with OR-Tools
    """
    try:
        # Create the data model
        data = create_data_model(orders, available_vehicles)
        
        # Create the routing index manager
        manager = pywrapcp.RoutingIndexManager(
            len(data['distance_matrix']),
            data['num_vehicles'],
            data['depot']
        )
        
        # Create Routing Model
        routing = pywrapcp.RoutingModel(manager)
        
        # Create and register a transit callback
        def distance_callback(from_index, to_index):
            """Returns the distance between the two nodes."""
            from_node = manager.IndexToNode(from_index)
            to_node = manager.IndexToNode(to_index)
            return data['distance_matrix'][from_node][to_node]
        
        transit_callback_index = routing.RegisterTransitCallback(distance_callback)
        
        # Define cost of each arc
        routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)
        
        # Add Distance constraint
        dimension_name = 'Distance'
        routing.AddDimension(
            transit_callback_index,
            0,  # no slack
            3000,  # vehicle maximum travel distance
            True,  # start cumul to zero
            dimension_name
        )
        distance_dimension = routing.GetDimensionOrDie(dimension_name)
        distance_dimension.SetGlobalSpanCostCoefficient(100)
        
        # Add Capacity constraint
        def demand_callback(from_index):
            """Returns the demand of the node."""
            from_node = manager.IndexToNode(from_index)
            return data['demands'][from_node]
        
        demand_callback_index = routing.RegisterUnaryTransitCallback(demand_callback)
        routing.AddDimensionWithVehicleCapacity(
            demand_callback_index,
            0,  # null capacity slack
            data['vehicle_capacities'],  # vehicle maximum capacities
            True,  # start cumul to zero
            'Capacity'
        )
        
        # Setting first solution heuristic
        search_parameters = pywrapcp.DefaultRoutingSearchParameters()
        search_parameters.first_solution_strategy = (
            routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
        )
        search_parameters.local_search_metaheuristic = (
            routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
        )
        search_parameters.time_limit.FromSeconds(1)
        
        # Solve the problem
        solution = routing.SolveWithParameters(search_parameters)
        
        # Extract solution
        if solution:
            return extract_solution(data, manager, routing, solution)
        else:
            logger.warning("No solution found by OR-Tools, using fallback heuristic")
            return optimize_distribution_routes_fallback(orders, available_vehicles)
            
    except Exception as e:
        logger.error(f"OR-Tools optimization failed: {str(e)}")
        return optimize_distribution_routes_fallback(orders, available_vehicles)

def optimize_distribution_routes_fallback(orders, available_vehicles):
    """Fallback heuristic if OR-Tools fails"""
    sorted_orders = sorted(orders, key=lambda x: x['distance_km'])
    routes = []
    vehicle_capacity = {
        'small': 500,   # kg
        'medium': 1000, # kg
        'large': 2000   # kg
    }
    
    for vehicle in available_vehicles:
        capacity = vehicle_capacity[vehicle['type']]
        current_load = 0
        vehicle_routes = []
        
        for order in sorted_orders:
            if order['quantity'] + current_load <= capacity:
                vehicle_routes.append(order)
                current_load += order['quantity']
                sorted_orders.remove(order)
        
        if vehicle_routes:
            total_distance = sum(route['distance_km'] for route in vehicle_routes)
            predicted_time, predicted_cost = predict_delivery_by_region(
                total_distance, 
                ['small', 'medium', 'large'].index(vehicle['type']),
                1,  # Default time of day
                1,  # Default road conditions
                0.5  # Default traffic level
            )
            
            routes.append({
                'vehicle_id': vehicle['id'],
                'vehicle_type': vehicle['type'],
                'orders': vehicle_routes,
                'total_distance': total_distance,
                'estimated_time': predicted_time,
                'estimated_cost': predicted_cost
            })
    
    return routes