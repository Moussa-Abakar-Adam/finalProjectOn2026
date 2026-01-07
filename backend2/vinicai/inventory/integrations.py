import joblib
import pandas as pd
import numpy as np
from datetime import date, datetime
from django.conf import settings
import os
import logging

logger = logging.getLogger(__name__)

# Cached models for performance
_MODELS = {
    'stock_predictor': None,
    'sales_forecaster': None
}

def load_model(model_name):
    """Safely load ML models with caching"""
    if _MODELS.get(model_name) is None:
        try:
            model_path = os.path.join(settings.ML_MODELS_DIR, f"{model_name}.pkl")
            _MODELS[model_name] = joblib.load(model_path)
            logger.info(f"Loaded {model_name} model successfully")
        except Exception as e:
            logger.error(f"Error loading {model_name}: {str(e)}")
            return None
    return _MODELS[model_name]

def predict_stock_needs(material_type, supplier, unit_cost, expiration_date):
    """Predict optimal stock quantity for raw materials"""
    model = load_model('stock_predictor')
    if not model:
        # Fallback heuristic based on material type
        defaults = {
            'Grapes': 1000,
            'Yeast': 200,
            'Oak Chips': 500,
            'Additives': 100,
            'Bottles': 2000
        }
        return defaults.get(material_type, 500)
    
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

def generate_sales_forecast(product_id, wine_type, vintage):
    """Predict sales demand for wine products"""
    model = load_model('sales_forecaster')
    if not model:
        # Fallback: 100 bottles/month for red, 80 for others
        return {'predicted_quantity': 100 if wine_type == 'RD' else 80}
    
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