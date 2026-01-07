import os
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.metrics import r2_score, mean_absolute_error
from sklearn.preprocessing import StandardScaler
import joblib
import json
from pathlib import Path

# 1. Setup paths
BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_PATH = BASE_DIR / 'ml' / 'datasets' / 'prepared_harvest_data.csv'
MODEL_DIR = BASE_DIR / 'ml' / 'models'
MODEL_PATH = MODEL_DIR / 'harvest_predictor.pkl'
METRICS_PATH = MODEL_DIR / 'harvest_model_metrics.json'

# 2. Load and validate data
if not DATA_PATH.exists():
    raise FileNotFoundError(f"Dataset not found at {DATA_PATH}")

df = pd.read_csv(DATA_PATH)
required_columns = ['yield_kg', 'brix', 'ph', 'temperature_avg', 'quality_score']
missing = [col for col in required_columns if col not in df.columns]

if missing:
    raise ValueError(f"Missing columns in dataset: {', '.join(missing)}")

# 3. Preprocess data
df = df.dropna(subset=required_columns)
X = df[['yield_kg', 'brix', 'ph', 'temperature_avg']]
y = df['quality_score']

# 4. Train/test split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# 5. Feature scaling
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

# 6. Hyperparameter tuning
param_grid = {
    'n_estimators': [50, 100, 200],
    'max_depth': [None, 10, 20, 30],
    'min_samples_split': [2, 5, 10]
}

model = RandomForestRegressor(random_state=42)
grid_search = GridSearchCV(model, param_grid, cv=5, scoring='r2', n_jobs=-1)
grid_search.fit(X_train_scaled, y_train)

# 7. Get best model
best_model = grid_search.best_estimator_

# 8. Evaluate
y_pred = best_model.predict(X_test_scaled)
r2 = r2_score(y_test, y_pred)
mae = mean_absolute_error(y_test, y_pred)

# 9. Save model and scaler
MODEL_DIR.mkdir(parents=True, exist_ok=True)
joblib.dump({
    'model': best_model,
    'scaler': scaler,
    'feature_names': list(X.columns)
}, MODEL_PATH)

# 10. Save metrics
metrics = {
    'r2_score': r2,
    'mae': mae,
    'best_params': grid_search.best_params_,
    'feature_importances': dict(zip(X.columns, best_model.feature_importances_))
}

with open(METRICS_PATH, 'w') as f:
    json.dump(metrics, f, indent=2)

print(f"Model trained and saved to {MODEL_PATH}")
print(f"R² Score: {r2:.4f}")
print(f"MAE: {mae:.4f}")