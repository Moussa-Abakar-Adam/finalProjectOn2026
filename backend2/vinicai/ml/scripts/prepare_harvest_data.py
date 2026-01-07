import pandas as pd
from pathlib import Path

# Setup paths
BASE_DIR = Path(__file__).resolve().parent.parent.parent
INPUT_PATH = BASE_DIR / 'ml' / 'datasets' / 'harvest_data.csv'
OUTPUT_PATH = BASE_DIR / 'ml' / 'datasets' / 'prepared_harvest_data.csv'

df = pd.read_csv(INPUT_PATH)

column_mapping = {
    'fixed acidity': 'ph',
    'residual sugar': 'brix',
    'alcohol': 'yield_kg',  # Using alcohol as proxy for yield
    'pH': 'ph',
    'quality': 'quality_score'
}
df = df.rename(columns=column_mapping)

# Calculate temperature average (dummy value since not in dataset)
df['temperature_avg'] = 22 + (df['quality_score'] - df['quality_score'].mean()) / 2

# Select and save relevant columns
df[['yield_kg', 'brix', 'ph', 'temperature_avg', 'quality_score']].to_csv(OUTPUT_PATH, index=False)
print(f"Prepared harvest data saved to {OUTPUT_PATH}")