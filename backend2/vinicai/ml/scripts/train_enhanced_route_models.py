#!/usr/bin/env python3
"""
Enhanced Route Model Training Script
Trains ML models for delivery time and cost prediction with improved features
"""

import os
import sys
import django
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import joblib

# Setup Django
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'vinicai.settings')
django.setup()

from django.conf import settings

def generate_enhanced_training_data():
    """Generate comprehensive training data for route optimization"""
    
    # Enhanced sample data with more realistic patterns
    np.random.seed(42)
    n_samples = 1000
    
    # Generate base features
    distances = np.random.exponential(50, n_samples)  # Most deliveries are local
    distances = np.clip(distances, 5, 500)  # Reasonable range
    
    vehicle_types = np.random.choice([0, 1, 2], n_samples, p=[0.3, 0.5, 0.2])  # Favor medium trucks
    time_of_day = np.random.choice([0, 1, 2], n_samples, p=[0.3, 0.4, 0.3])
    road_conditions = np.random.choice([0, 1, 2], n_samples, p=[0.2, 0.6, 0.2])
    
    # Traffic levels based on time of day
    traffic_levels = []
    for tod in time_of_day:
        if tod == 0:  # Morning
            traffic_levels.append(np.random.normal(0.4, 0.1))
        elif tod == 1:  # Afternoon
            traffic_levels.append(np.random.normal(0.7, 0.15))
        else:  # Evening
            traffic_levels.append(np.random.normal(0.8, 0.2))
    
    traffic_levels = np.clip(traffic_levels, 0.1, 1.0)
    
    # Calculate delivery times with realistic patterns
    delivery_times = []
    costs = []
    
    for i in range(n_samples):
        dist = distances[i]
        veh_type = vehicle_types[i]
        tod = time_of_day[i]
        road = road_conditions[i]
        traffic = traffic_levels[i]
        
        # Base time calculation (speed varies by vehicle and conditions)
        base_speeds = [45, 60, 55]  # km/h for small van, medium truck, large truck
        speed = base_speeds[veh_type]
        
        # Adjust speed for conditions
        if road == 0:  # Good roads
            speed *= 1.1
        elif road == 2:  # Poor roads
            speed *= 0.8
        
        # Traffic impact
        speed *= (1 - traffic * 0.4)  # Traffic can reduce speed by up to 40%
        
        # Calculate time
        base_time = dist / speed
        
        # Add loading/unloading time
        loading_time = 0.5 + (veh_type * 0.2)  # Larger vehicles take longer to load
        
        total_time = base_time + loading_time
        
        # Add some randomness
        total_time *= np.random.normal(1.0, 0.1)
        total_time = max(0.5, total_time)  # Minimum 30 minutes
        
        delivery_times.append(total_time)
        
        # Calculate costs
        # Base cost per km varies by vehicle type
        base_costs_per_km = [1.2, 1.8, 2.5]  # USD per km
        fuel_costs = [0.8, 1.2, 1.8]  # USD per km for fuel
        
        base_cost = dist * base_costs_per_km[veh_type]
        fuel_cost = dist * fuel_costs[veh_type]
        
        # Time-based costs (driver wages)
        driver_cost = total_time * 15  # $15 per hour
        
        # Traffic penalty (more fuel consumption)
        traffic_penalty = traffic * dist * 0.3
        
        # Road condition penalty
        road_penalty = road * dist * 0.2
        
        total_cost = base_cost + fuel_cost + driver_cost + traffic_penalty + road_penalty
        
        # Add some randomness
        total_cost *= np.random.normal(1.0, 0.05)
        total_cost = max(10, total_cost)  # Minimum cost
        
        costs.append(total_cost)
    
    # Create DataFrame
    data = pd.DataFrame({
        'distance_km': distances,
        'vehicle_type': vehicle_types,
        'time_of_day': time_of_day,
        'road_conditions': road_conditions,
        'traffic_level': traffic_levels,
        'delivery_time_hours': delivery_times,
        'cost': costs
    })
    
    return data

def train_models(region='kigali'):
    """Train enhanced ML models for route optimization"""
    
    print(f"Training enhanced route models for {region}...")
    
    # Generate training data
    df = generate_enhanced_training_data()
    
    print(f"Generated {len(df)} training samples")
    print(f"Data summary:")
    print(df.describe())
    
    # Features and targets
    feature_columns = ['distance_km', 'vehicle_type', 'time_of_day', 'road_conditions', 'traffic_level']
    X = df[feature_columns]
    y_time = df['delivery_time_hours']
    y_cost = df['cost']
    
    # Split data
    X_train, X_test, y_time_train, y_time_test = train_test_split(
        X, y_time, test_size=0.2, random_state=42
    )
    X_train, X_test, y_cost_train, y_cost_test = train_test_split(
        X, y_cost, test_size=0.2, random_state=42
    )
    
    # Train delivery time model
    print("Training delivery time model...")
    time_model = RandomForestRegressor(
        n_estimators=200,
        max_depth=15,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=42
    )
    time_model.fit(X_train, y_time_train)
    
    # Evaluate time model
    time_pred = time_model.predict(X_test)
    time_mae = mean_absolute_error(y_time_test, time_pred)
    time_r2 = r2_score(y_time_test, time_pred)
    
    print(f"Time Model - MAE: {time_mae:.3f} hours, R²: {time_r2:.3f}")
    
    # Train cost model
    print("Training delivery cost model...")
    cost_model = RandomForestRegressor(
        n_estimators=200,
        max_depth=15,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=42
    )
    cost_model.fit(X_train, y_cost_train)
    
    # Evaluate cost model
    cost_pred = cost_model.predict(X_test)
    cost_mae = mean_absolute_error(y_cost_test, cost_pred)
    cost_r2 = r2_score(y_cost_test, cost_pred)
    
    print(f"Cost Model - MAE: ${cost_mae:.2f}, R²: {cost_r2:.3f}")
    
    # Save models
    model_dir = os.path.join(settings.ML_MODELS_DIR, f'{region}_route_models')
    os.makedirs(model_dir, exist_ok=True)
    
    # Save models
    joblib.dump(time_model, os.path.join(model_dir, 'delivery_time_model.pkl'))
    joblib.dump(cost_model, os.path.join(model_dir, 'delivery_cost_model.pkl'))
    joblib.dump(feature_columns, os.path.join(model_dir, 'feature_names.pkl'))
    
    # Save training data for reference
    df.to_csv(os.path.join(model_dir, 'training_data.csv'), index=False)
    
    # Feature importance analysis
    print("\nFeature Importance (Time Model):")
    for feature, importance in zip(feature_columns, time_model.feature_importances_):
        print(f"  {feature}: {importance:.3f}")
    
    print("\nFeature Importance (Cost Model):")
    for feature, importance in zip(feature_columns, cost_model.feature_importances_):
        print(f"  {feature}: {importance:.3f}")
    
    print(f"\nModels saved to: {model_dir}")
    
    return time_mae, cost_mae, time_r2, cost_r2

def test_predictions():
    """Test the trained models with sample predictions"""
    
    print("\nTesting model predictions...")
    
    # Load models
    model_dir = os.path.join(settings.ML_MODELS_DIR, 'kigali_route_models')
    
    try:
        time_model = joblib.load(os.path.join(model_dir, 'delivery_time_model.pkl'))
        cost_model = joblib.load(os.path.join(model_dir, 'delivery_cost_model.pkl'))
        
        # Test scenarios
        test_cases = [
            {'distance_km': 25, 'vehicle_type': 1, 'time_of_day': 1, 'road_conditions': 1, 'traffic_level': 0.6},
            {'distance_km': 100, 'vehicle_type': 2, 'time_of_day': 0, 'road_conditions': 0, 'traffic_level': 0.3},
            {'distance_km': 15, 'vehicle_type': 0, 'time_of_day': 2, 'road_conditions': 2, 'traffic_level': 0.8},
        ]
        
        vehicle_names = ['Small Van', 'Medium Truck', 'Large Truck']
        time_names = ['Morning', 'Afternoon', 'Evening']
        road_names = ['Good', 'Average', 'Poor']
        
        for i, case in enumerate(test_cases):
            features = np.array([[case['distance_km'], case['vehicle_type'], 
                                case['time_of_day'], case['road_conditions'], 
                                case['traffic_level']]])
            
            pred_time = time_model.predict(features)[0]
            pred_cost = cost_model.predict(features)[0]
            
            print(f"\nTest Case {i+1}:")
            print(f"  Distance: {case['distance_km']} km")
            print(f"  Vehicle: {vehicle_names[case['vehicle_type']]}")
            print(f"  Time: {time_names[case['time_of_day']]}")
            print(f"  Roads: {road_names[case['road_conditions']]}")
            print(f"  Traffic: {case['traffic_level']:.1f}")
            print(f"  → Predicted Time: {pred_time:.1f} hours")
            print(f"  → Predicted Cost: ${pred_cost:.2f}")
        
    except Exception as e:
        print(f"Error testing predictions: {e}")

if __name__ == "__main__":
    print("Enhanced Route Model Training")
    print("=" * 40)
    
    # Train models for different regions
    regions = ['kigali', 'default']
    
    for region in regions:
        print(f"\nTraining models for {region}...")
        try:
            time_mae, cost_mae, time_r2, cost_r2 = train_models(region)
            print(f"✅ {region} models trained successfully!")
            print(f"   Time MAE: {time_mae:.3f}h, R²: {time_r2:.3f}")
            print(f"   Cost MAE: ${cost_mae:.2f}, R²: {cost_r2:.3f}")
        except Exception as e:
            print(f"❌ Error training {region} models: {e}")
    
    # Test predictions
    test_predictions()
    
    print("\n🎉 Training completed!")
    print("Models are ready for route optimization.")