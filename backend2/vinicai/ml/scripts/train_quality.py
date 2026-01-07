import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import joblib
import os
import numpy as np

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_PATH = os.path.join(BASE_DIR, 'datasets/quality_metrics.csv')
MODEL_PATH = os.path.join(BASE_DIR, 'models/quality_classifier.pkl')

# Load and preprocess data
df = pd.read_csv(DATA_PATH)
df['timestamp'] = pd.to_datetime(df['timestamp'])
df['hour'] = df['timestamp'].dt.hour
df['day_part'] = pd.cut(df['hour'], bins=[0, 6, 12, 18, 24], labels=['night', 'morning', 'afternoon', 'evening'])

# Feature engineering
features = df[['temperature', 'humidity', 'ph', 'alcohol', 'sugar']]
features = pd.get_dummies(features.join(pd.get_dummies(df['day_part'])), columns=['day_part'])

# Train model
scaler = StandardScaler()
scaled_features = scaler.fit_transform(features)

model = IsolationForest(contamination=0.05, random_state=42)
model.fit(scaled_features)

# Test performance
df['predicted_anomaly'] = model.predict(scaled_features)
df['predicted_anomaly'] = np.where(df['predicted_anomaly'] == -1, 1, 0)
accuracy = (df['anomaly'] == df['predicted_anomaly']).mean()
print(f"Anomaly detection accuracy: {accuracy:.2%}")

# Save model
os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
joblib.dump({
    'model': model,
    'scaler': scaler
}, MODEL_PATH)
print(f"Model saved to {MODEL_PATH}")