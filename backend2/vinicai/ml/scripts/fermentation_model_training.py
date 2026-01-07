import os
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix
from sklearn.preprocessing import StandardScaler
import joblib
import json
from datetime import datetime
from pathlib import Path

# 1. Setup paths
BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_PATH = BASE_DIR / 'ml' / 'datasets' / 'prepared_fermentation_readings.csv'
MODEL_DIR = BASE_DIR / 'ml' / 'models'
MODEL_PATH = MODEL_DIR / 'fermentation_monitor.pkl'
METRICS_PATH = MODEL_DIR / 'fermentation_model_metrics.json'

# 2. Load and validate data
if not DATA_PATH.exists():
    raise FileNotFoundError(f"Dataset not found at {DATA_PATH}")

df = pd.read_csv(DATA_PATH)
required_columns = [
    'batch_id', 'timestamp', 'batch_start', 
    'temperature', 'humidity', 'sugar_content', 'anomaly'
]
missing = [col for col in required_columns if col not in df.columns]

if missing:
    raise ValueError(f"Missing columns in dataset: {', '.join(missing)}")

# 3. Preprocess data
df = df.dropna(subset=required_columns)

# Convert timestamps
df['timestamp'] = pd.to_datetime(df['timestamp'])
df['batch_start'] = pd.to_datetime(df['batch_start'])

# Calculate elapsed hours
df['elapsed_hours'] = (df['timestamp'] - df['batch_start']).dt.total_seconds() / 3600
df['hour'] = df['timestamp'].dt.hour

# Create features
features = ['temperature', 'humidity', 'sugar_content', 'hour', 'elapsed_hours']
X = df[features]
y = df['anomaly']

# 4. Train/test split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# 5. Feature scaling
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

# 6. Hyperparameter tuning
param_grid = {
    'n_estimators': [50, 100, 200],
    'max_depth': [None, 10, 20, 30],
    'min_samples_split': [2, 5, 10],
    'class_weight': [None, 'balanced']
}

model = RandomForestClassifier(random_state=42)
grid_search = GridSearchCV(model, param_grid, cv=5, scoring='f1', n_jobs=-1)
grid_search.fit(X_train_scaled, y_train)

# 7. Get best model
best_model = grid_search.best_estimator_

# 8. Evaluate
y_pred = best_model.predict(X_test_scaled)
accuracy = accuracy_score(y_test, y_pred)
f1 = f1_score(y_test, y_pred)
conf_matrix = confusion_matrix(y_test, y_pred).tolist()

# 9. Save model and scaler
MODEL_DIR.mkdir(parents=True, exist_ok=True)
joblib.dump({
    'model': best_model,
    'scaler': scaler,
    'feature_names': features
}, MODEL_PATH)

# 10. Save metrics
metrics = {
    'accuracy': accuracy,
    'f1_score': f1,
    'confusion_matrix': conf_matrix,
    'best_params': grid_search.best_params_,
    'feature_importances': dict(zip(features, best_model.feature_importances_))
}

with open(METRICS_PATH, 'w') as f:
    json.dump(metrics, f, indent=2)

print(f"Model trained and saved to {MODEL_PATH}")
print(f"Accuracy: {accuracy:.4f}")
print(f"F1 Score: {f1:.4f}")