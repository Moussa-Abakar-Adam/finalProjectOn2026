import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
import joblib
from pathlib import Path

def train_stock_model():
    """Train a simple stock prediction model"""
    # Generate sample data
    np.random.seed(42)
    
    materials = ['grapes', 'yeast', 'oak chips', 'additives', 'bottles', 'corks', 'labels', 'packaging']
    suppliers = ['Supplier_A', 'Supplier_B', 'Supplier_C', 'Supplier_D']
    
    data = []
    for _ in range(1000):
        material = np.random.choice(materials)
        supplier = np.random.choice(suppliers)
        unit_cost = np.random.uniform(1, 100)
        days_until_expiry = np.random.randint(1, 365)
        month = np.random.randint(1, 13)
        day_of_week = np.random.randint(0, 7)
        
        # Calculate optimal quantity (simplified logic)
        base_quantity = {
            'grapes': 1000, 'yeast': 200, 'oak chips': 500, 
            'additives': 100, 'bottles': 2000, 'corks': 1500,
            'labels': 3000, 'packaging': 1000
        }[material]
        
        optimal_quantity = base_quantity * (1 + 0.1 * (unit_cost / 50)) * (1 - 0.2 * (days_until_expiry / 365))
        
        data.append({
            'material_type': material,
            'supplier': supplier,
            'unit_cost': unit_cost,
            'days_until_expiry': days_until_expiry,
            'month': month,
            'day_of_week': day_of_week,
            'optimal_quantity': optimal_quantity
        })
    
    df = pd.DataFrame(data)
    
    # Convert categorical variables to numerical
    df = pd.get_dummies(df, columns=['material_type', 'supplier'])
    
    # Features and target
    X = df.drop('optimal_quantity', axis=1)
    y = df['optimal_quantity']
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Train model
    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)
    
    # Save model
    model_path = Path(__file__).resolve().parent.parent / 'ml_models' / 'stock_predictor.pkl'
    model_path.parent.mkdir(exist_ok=True)
    joblib.dump(model, model_path)
    print(f"Stock model trained and saved to {model_path}")

def train_sales_model():
    """Train a simple sales forecast model"""
    # Generate sample data
    np.random.seed(42)
    
    wine_types = ['RD', 'WT', 'RS', 'SP']
    
    data = []
    for _ in range(1000):
        wine_type = np.random.choice(wine_types)
        vintage = np.random.randint(2010, 2023)
        current_year = np.random.randint(2015, 2023)
        month = np.random.randint(1, 13)
        quarter = (month-1)//3 + 1
        season = 'winter' if month in [12, 1, 2] else \
                 'spring' if month in [3, 4, 5] else \
                 'summer' if month in [6, 7, 8] else 'autumn'
        
        # Calculate predicted quantity (simplified logic)
        base_quantity = 100 if wine_type == 'RD' else 80
        seasonal_factor = 1.5 if season in ['winter', 'spring'] else 1.0
        age_factor = 1.2 if (current_year - vintage) > 5 else 1.0
        
        predicted_quantity = base_quantity * seasonal_factor * age_factor
        
        data.append({
            'wine_type': wine_type,
            'vintage': vintage,
            'current_year': current_year,
            'month': month,
            'quarter': quarter,
            'season': season,
            'predicted_quantity': predicted_quantity
        })
    
    df = pd.DataFrame(data)
    
    # Convert categorical variables to numerical
    df = pd.get_dummies(df, columns=['wine_type', 'season'])
    
    # Features and target
    X = df.drop('predicted_quantity', axis=1)
    y = df['predicted_quantity']
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Train model
    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)
    
    # Save model
    model_path = Path(__file__).resolve().parent.parent / 'ml_models' / 'sales_forecaster.pkl'
    model_path.parent.mkdir(exist_ok=True)
    joblib.dump(model, model_path)
    print(f"Sales model trained and saved to {model_path}")

if __name__ == "__main__":
    train_stock_model()
    train_sales_model()