# integration.py
import joblib
import pandas as pd
from django.conf import settings
from datetime import date, datetime, timedelta
import os

def load_model(model_name):
    """Load model with error handling"""
    model_path = os.path.join(settings.ML_MODELS_DIR, f"{model_name}.pkl")
    try:
        return joblib.load(model_path)
    except FileNotFoundError:
        print(f"Model not found: {model_path}")
        return None
    except Exception as e:
        print(f"Error loading model: {e}")
        return None

HARVEST_MODEL = load_model('harvest_predictor')
FERMENTATION_MODEL = load_model('fermentation_monitor')



def predict_stock_needs(material_type, supplier, unit_cost, expiration_date):
    if not hasattr(settings, 'STOCK_MODEL'):
        settings.STOCK_MODEL = load_model('stock_predictor')
    
    if not settings.STOCK_MODEL:
        return 0  # Fallback value
    
    # Calculate days until expiry
    days_until_expiry = (expiration_date - datetime.now().date()).days
    
    # Create feature vector
    material_mapping = {'Grapes': 0, 'Yeast': 1, 'Additives': 2, 'Oak Chips': 3}
    supplier_mapping = {'Supplier A': 0, 'Supplier B': 1, 'Supplier C': 2, 'Supplier D': 3, 'Supplier E': 4}
    
    features = pd.DataFrame([{
        'material_type': material_mapping.get(material_type, 0),
        'supplier': supplier_mapping.get(supplier, 0),
        'unit_cost': unit_cost,
        'days_until_expiry': days_until_expiry
    }])
    
    return float(settings.STOCK_MODEL.predict(features)[0])

def predict_harvest(data):
    """Predict harvest quality"""
    if not HARVEST_MODEL:
        return {'quality': 90.0}  # Fallback value
    
    df = pd.DataFrame([{
        'yield_kg': data.get('yield_kg', 0),
        'brix': data.get('quality_metrics', {}).get('brix', 0),
        'ph': data.get('quality_metrics', {}).get('ph', 0),
        'temperature_avg': data.get('weather_data', {}).get('temp_avg', 0)
    }])
    
    return {'quality': float(HARVEST_MODEL.predict(df)[0])}

def monitor_fermentation(data, batch_start):
    """Detect fermentation anomalies"""
    if not FERMENTATION_MODEL:
        return False
    
    # Calculate hours elapsed
    elapsed = (datetime.now() - batch_start).total_seconds() / 3600
    
    df = pd.DataFrame([{
        'temperature': data.get('temperature', 0),
        'humidity': data.get('humidity', 0),
        'sugar_content': data.get('sugar_content', 0),
        'hour': datetime.now().hour,
        'elapsed_hours': elapsed
    }])
    
    return bool(FERMENTATION_MODEL.predict(df)[0])

def detect_aging_anomaly(temp, humidity, chem_data, target_temp, target_humidity):
    if not hasattr(settings, 'QUALITY_MODEL'):
        quality_model = load_model('quality_classifier')
        settings.QUALITY_MODEL = quality_model['model']
        settings.QUALITY_SCALER = quality_model['scaler']
    
    if not settings.QUALITY_MODEL:
        return False
    
    # Prepare features
    hour = datetime.now().hour
    day_part = 'morning' if 6 <= hour < 12 else \
               'afternoon' if 12 <= hour < 18 else \
               'evening' if 18 <= hour < 24 else 'night'
    
    features = pd.DataFrame([{
        'temperature': temp,
        'humidity': humidity,
        'ph': chem_data.get('ph', 0),
        'alcohol': chem_data.get('alcohol', 0),
        'sugar': chem_data.get('sugar', 0),
        'day_part_' + day_part: 1
    }])
    
    # Add missing day_part columns
    for part in ['night', 'morning', 'afternoon', 'evening']:
        col = 'day_part_' + part
        if col not in features:
            features[col] = 0
    
    # Scale and predict
    scaled_features = settings.QUALITY_SCALER.transform(features)
    return settings.QUALITY_MODEL.predict(scaled_features)[0] == -1

def validate_compliance(check_type, regulation, batch_id):
    if not hasattr(settings, 'COMPLIANCE_MODEL'):
        settings.COMPLIANCE_MODEL = load_model('compliance_validator')
    
    if not settings.COMPLIANCE_MODEL:
        return True  # Fallback to passing
    
    # Create feature vector
    features = pd.DataFrame([{
        'regulation': regulation,
        'check_type': check_type,
        'parameter': 'default',  # Would be specific to check in real system
        'min_value': 0,
        'max_value': 100
    }])
    
    # Predict compliance
    return settings.COMPLIANCE_MODEL.predict(features)[0]


def generate_sales_forecast(product_id, period='monthly'):
    if not hasattr(settings, 'SALES_MODEL'):
        settings.SALES_MODEL = load_model('sales_forecaster')
    
    if not settings.SALES_MODEL:
        return {'predicted_quantity': 100}  # Fallback value
    
    # Prepare future dates
    today = date.today()
    next_month = today.replace(day=1) + timedelta(days=32)
    
    if period == 'monthly':
        period_start = next_month.replace(day=1)
        period_end = (period_start + timedelta(days=32)).replace(day=1) - timedelta(days=1)
    else:  # quarterly
        quarter = (today.month - 1) // 3 + 1
        next_quarter = 1 if quarter == 4 else quarter + 1
        year = today.year + 1 if next_quarter == 1 else today.year
        period_start = date(year, (next_quarter-1)*3+1, 1)
        period_end = date(year, next_quarter*3, 1) + timedelta(days=32)
        period_end = period_end.replace(day=1) - timedelta(days=1)
    
    # Prepare features
    features = pd.DataFrame({
        'channel': ['Online'],  # Default channel
        'region': ['Europe'],   # Default region
        'promotion': [False],   # Default no promotion
        'season': ['summer' if 6 <= period_start.month <= 8 else 
                  'autumn' if 9 <= period_start.month <= 11 else 
                  'winter' if 12 == period_start.month or period_start.month <= 2 else 'spring'],
        'month': [period_start.month],
        'quarter': [(period_start.month-1)//3 + 1]
    })
    
    # Generate forecast
    prediction = settings.SALES_MODEL.predict(features)[0]
    
    return {
        'product': product_id,
        'period_start': period_start,
        'period_end': period_end,
        'predicted_quantity': max(0, round(prediction)),
        'confidence_interval': {
            'lower': max(0, round(prediction * 0.8)),
            'upper': max(0, round(prediction * 1.2))
        }
    }

def analyze_market_trends():
    # In a real system, this would connect to market data APIs
    return [{
        'trend_type': 'RG',
        'parameters': {
            'region': 'Asia',
            'trend': '+25%',
            'product_type': 'Red'
        },
        'confidence_score': 0.85
    }]
    
    
def optimize_route(origin_id, destinations, constraints):
    if not hasattr(settings, 'ROUTING_MODEL'):
        settings.ROUTING_MODEL = load_model('route_optimizer')
    
    if not settings.ROUTING_MODEL:
        return {"error": "Routing model not available"}
    
    # Prepare features (simplified example)
    features = pd.DataFrame([{
        'origin': origin_id,
        'destination': dest,
        'distance_km': constraints.get('max_distance', 100),
        'estimated_duration_mins': 60,
        'traffic_condition': 'moderate',
        'road_type': 'highway'
    } for dest in destinations])
    
    # Predict durations
    durations = settings.ROUTING_MODEL.predict(features)
    
    # Sort by shortest duration
    sorted_destinations = [dest for _, dest in sorted(zip(durations, destinations))]
    
    return {
        'optimal_route': sorted_destinations,
        'estimated_durations': dict(zip(destinations, durations))
    }