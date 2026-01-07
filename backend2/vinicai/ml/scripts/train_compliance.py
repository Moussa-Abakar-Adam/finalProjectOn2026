import pandas as pd
import joblib
import os
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_PATH = os.path.join(BASE_DIR, 'datasets/compliance_rules.csv')
MODEL_PATH = os.path.join(BASE_DIR, 'models/compliance_validator.pkl')

# Load data
df = pd.read_csv(DATA_PATH)

# Preprocessing pipeline
preprocessor = ColumnTransformer(
    transformers=[
        ('cat', OneHotEncoder(), ['regulation', 'check_type'])
    ],
    remainder='passthrough'
)

# Create pipeline
pipeline = Pipeline([
    ('preprocessor', preprocessor),
    ('classifier', RandomForestClassifier(random_state=42))
])

# Train model (this is a rules-based model, so we're "training" it to remember the rules)
pipeline.fit(df, df['required'])  # In real system, this would connect to compliance database

# Save model
os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
joblib.dump(pipeline, MODEL_PATH)
print(f"Compliance validator saved to {MODEL_PATH}")