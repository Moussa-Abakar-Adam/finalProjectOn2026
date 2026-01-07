import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
import joblib
import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_PATH = os.path.join(BASE_DIR, 'datasets/distribution_routes.csv')
MODEL_PATH = os.path.join(BASE_DIR, 'models/route_optimizer.pkl')

# Load data
df = pd.read_csv(DATA_PATH)

# Feature engineering
df['duration_diff'] = df['actual_duration_mins'] - df['estimated_duration_mins']

# Preprocessing
categorical_features = ['origin', 'destination', 'traffic_condition', 'road_type']
numerical_features = ['distance_km', 'estimated_duration_mins']

preprocessor = ColumnTransformer(
    transformers=[
        ('cat', OneHotEncoder(handle_unknown='ignore'), categorical_features),
        ('num', 'passthrough', numerical_features)
    ]
)

# Create pipeline
pipeline = Pipeline([
    ('preprocessor', preprocessor),
    ('regressor', RandomForestRegressor(n_estimators=150, random_state=42))
])

# Prepare features and target
X = df.drop(['actual_duration_mins', 'duration_diff'], axis=1)
y = df['actual_duration_mins']

# Train-test split
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Train model
pipeline.fit(X_train, y_train)

# Evaluate
score = pipeline.score(X_test, y_test)
print(f"Model R² score: {score:.2%}")

# Save model
os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
joblib.dump(pipeline, MODEL_PATH)
print(f"Model saved to {MODEL_PATH}")