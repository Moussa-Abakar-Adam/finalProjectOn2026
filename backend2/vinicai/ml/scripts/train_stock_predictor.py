import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
import joblib
import os
from datetime import datetime

# Constants
DATA_PATH = '../datasets/stock_data.csv'
MODEL_PATH = '../models/stock_predictor.pkl'
FEATURES = ['material_type', 'supplier', 'unit_cost', 'days_until_expiry', 'month']
TARGET = 'optimal_quantity'

def generate_sample_data(num_records=5000):
    """Generate realistic sample dataset"""
    materials = ['Grapes', 'Yeast', 'Oak Chips', 'Additives', 'Bottles', 'Corks', 'Labels']
    suppliers = ['VineSuppliers', 'WineCraft', 'BarrelMasters', 'BottleEmporium', 'LabelExperts']
    
    data = {
        'material_type': np.random.choice(materials, num_records, p=[0.4, 0.1, 0.1, 0.1, 0.2, 0.05, 0.05]),
        'supplier': np.random.choice(suppliers, num_records),
        'unit_cost': np.random.uniform(0.5, 50, num_records),
        'days_until_expiry': np.random.randint(1, 365, num_records),
        'month': np.random.randint(1, 13, num_records),
        'optimal_quantity': np.zeros(num_records)
    }
    
    # Set realistic quantities based on material type
    for i, row in enumerate(data['material_type']):
        if row == 'Grapes':
            data['optimal_quantity'][i] = np.random.uniform(500, 2000)
        elif row == 'Bottles':
            data['optimal_quantity'][i] = np.random.uniform(1000, 5000)
        elif row == 'Yeast':
            data['optimal_quantity'][i] = np.random.uniform(50, 300)
        else:
            data['optimal_quantity'][i] = np.random.uniform(100, 1000)
            
        # Adjust based on supplier reliability
        supplier = data['supplier'][i]
        if supplier == 'VineSuppliers':
            data['optimal_quantity'][i] *= 0.9
        elif supplier == 'BarrelMasters':
            data['optimal_quantity'][i] *= 1.1
            
        # Seasonal adjustment
        month = data['month'][i]
        if month in [8, 9, 10]:  # Harvest season
            if row == 'Grapes':
                data['optimal_quantity'][i] *= 1.5
            elif row == 'Bottles':
                data['optimal_quantity'][i] *= 1.2
    
    return pd.DataFrame(data)

def train_model():
    """Train and save stock prediction model"""
    # Load or generate data
    if os.path.exists(DATA_PATH):
        df = pd.read_csv(DATA_PATH)
    else:
        df = generate_sample_data()
        os.makedirs(os.path.dirname(DATA_PATH), exist_ok=True)
        df.to_csv(DATA_PATH, index=False)
    
    # Preprocessing
    X = df[FEATURES]
    y = df[TARGET]
    
    # Preprocessor for categorical features
    categorical_features = ['material_type', 'supplier']
    preprocessor = ColumnTransformer(
        transformers=[
            ('cat', OneHotEncoder(handle_unknown='ignore'), categorical_features)
        ],
        remainder='passthrough'
    )
    
    # Create pipeline
    model = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('regressor', RandomForestRegressor(n_estimators=100, random_state=42))
    ])
    
    # Train/test split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Train model
    model.fit(X_train, y_train)
    
    # Evaluate
    train_score = model.score(X_train, y_train)
    test_score = model.score(X_test, y_test)
    print(f"Training R²: {train_score:.4f}")
    print(f"Testing R²: {test_score:.4f}")
    
    # Save model
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    print(f"Model saved to {MODEL_PATH}")
    
    return model

if __name__ == "__main__":
    print(f"Starting model training at {datetime.now()}")
    trained_model = train_model()
    print("Training completed successfully")