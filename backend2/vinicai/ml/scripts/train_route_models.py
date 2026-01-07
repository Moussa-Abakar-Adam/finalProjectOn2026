import os
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import joblib
from pathlib import Path

# Setup paths
BASE_DIR = Path(__file__).resolve().parent.parent
ML_MODELS_DIR = BASE_DIR / 'ml_models'
os.makedirs(ML_MODELS_DIR, exist_ok=True)

# Generate more comprehensive training data
def generate_training_data():
    """Generate comprehensive training data for route optimization"""
    np.random.seed(42)
    n_samples = 1000
    
    data = {
        'distance_km': np.random.uniform(10, 500, n_samples),
        'vehicle_type': np.random.choice([0, 1, 2], n_samples),  # 0=Small, 1=Medium, 2=Large
        'time_of_day': np.random.choice([0, 1, 2], n_samples),   # 0=Morning, 1=Afternoon, 2=Evening
        'road_conditions': np.random.choice([0, 1, 2], n_samples),  # 0=Good, 1=Average, 2=Poor
        'traffic_level': np.random.uniform(0, 1, n_samples),  # 0-1 scale
    }
    
    # Calculate delivery time (more realistic)
    data['delivery_time_hours'] = (
        data['distance_km'] / 50 *  # Base speed 50 km/h
        (1 + 0.2 * data['vehicle_type']) *  # Larger vehicles are slower
        (1 + 0.3 * data['time_of_day']) *   # Traffic effects
        (1 + 0.4 * data['road_conditions']) *  # Road condition effects
        (1 + 0.5 * data['traffic_level'])   # Traffic level effects
    )
    
    # Calculate cost (more realistic)
    data['cost'] = (
        data['distance_km'] * 1.5 *  # Base cost $1.5/km
        (1 + 0.1 * data['vehicle_type']) *  # Larger vehicles cost more
        (1 + 0.2 * data['road_conditions'])  # Bad roads increase cost
    )
    
    return pd.DataFrame(data)

def train_models():
    """Train delivery time and cost prediction models"""
    print("Generating training data...")
    df = generate_training_data()
    
    # Features and targets
    features = ['distance_km', 'vehicle_type', 'time_of_day', 'road_conditions', 'traffic_level']
    X = df[features]
    y_time = df['delivery_time_hours']
    y_cost = df['cost']
    
    # Split data
    X_train, X_test, y_time_train, y_time_test = train_test_split(X, y_time, test_size=0.2, random_state=42)
    _, _, y_cost_train, y_cost_test = train_test_split(X, y_cost, test_size=0.2, random_state=42)
    
    # Train delivery time model
    print("Training delivery time model...")
    time_model = RandomForestRegressor(n_estimators=100, random_state=42)
    time_model.fit(X_train, y_time_train)
    time_pred = time_model.predict(X_test)
    time_mae = mean_absolute_error(y_time_test, time_pred)
    
    # Train cost model
    print("Training cost model...")
    cost_model = RandomForestRegressor(n_estimators=100, random_state=42)
    cost_model.fit(X_train, y_cost_train)
    cost_pred = cost_model.predict(X_test)
    cost_mae = mean_absolute_error(y_cost_test, cost_pred)
    
    # Save models
    model_path = ML_MODELS_DIR / 'route_models'
    os.makedirs(model_path, exist_ok=True)
    
    joblib.dump(time_model, model_path / 'delivery_time_model.pkl')
    joblib.dump(cost_model, model_path / 'delivery_cost_model.pkl')
    
    # Save feature names for later use
    joblib.dump(features, model_path / 'feature_names.pkl')
    
    print(f"Models trained and saved to {model_path}")
    print(f"Time MAE: {time_mae:.2f} hours")
    print(f"Cost MAE: ${cost_mae:.2f}")
    
    return time_mae, cost_mae

if __name__ == "__main__":
    train_models()