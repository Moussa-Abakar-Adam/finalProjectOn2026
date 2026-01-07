import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from pathlib import Path

# Setup paths
BASE_DIR = Path(__file__).resolve().parent.parent.parent
INPUT_PATH = BASE_DIR / 'ml' / 'datasets' / 'fermentation_readings.csv'
OUTPUT_PATH = BASE_DIR / 'ml' / 'datasets' / 'prepared_fermentation_readings.csv'

try:
    df = pd.read_csv(INPUT_PATH)
    print("Using existing fermentation dataset")
except FileNotFoundError:
    print("Generating enhanced fermentation data with more anomalies")
    # Generate sample data
    data = []
    anomaly_count = 0
    total_readings = 0
    
    for batch_id in range(1, 51):  # 50 batches
        batch_start = datetime.now() - timedelta(days=np.random.randint(1, 30))
        status_duration = {
            'PR': 120,  # Primary fermentation
            'ML': 72,   # Malolactic fermentation
            'AG': 240   # Aging
        }
        current_status = np.random.choice(['PR', 'ML', 'AG'], p=[0.6, 0.3, 0.1])
        hours = status_duration[current_status]
        
        for hour in range(0, hours, 2):
            timestamp = batch_start + timedelta(hours=hour)
            total_readings += 1
            
            # Base values based on fermentation stage
            if current_status == 'PR':
                base_temp = 22 + np.random.uniform(-0.5, 0.5)
                base_humidity = 65 + np.random.uniform(-2, 2)
                base_sugar = 20 - (hour / 15)
            elif current_status == 'ML':
                base_temp = 24 + np.random.uniform(-0.5, 0.5)
                base_humidity = 70 + np.random.uniform(-2, 2)
                base_sugar = 10 - (hour / 25)
            else:  # AG
                base_temp = 18 + np.random.uniform(-0.5, 0.5)
                base_humidity = 75 + np.random.uniform(-2, 2)
                base_sugar = 5 - (hour / 50)
            
            # Increase anomaly probability to 25%
            is_anomaly = np.random.random() < 0.25
            
            if is_anomaly:
                anomaly_count += 1
                anomaly_type = np.random.choice(['temp_high', 'temp_low', 'humidity_high', 
                                                'humidity_low', 'sugar_drop', 'sugar_stuck'])
                
                if anomaly_type == 'temp_high':
                    temperature = base_temp + np.random.uniform(5, 10)
                    humidity = base_humidity + np.random.uniform(-5, 5)
                    sugar_content = base_sugar + np.random.uniform(-1, 1)
                elif anomaly_type == 'temp_low':
                    temperature = base_temp - np.random.uniform(5, 8)
                    humidity = base_humidity + np.random.uniform(-5, 5)
                    sugar_content = base_sugar + np.random.uniform(-1, 1)
                elif anomaly_type == 'humidity_high':
                    temperature = base_temp + np.random.uniform(-1, 1)
                    humidity = base_humidity + np.random.uniform(15, 25)
                    sugar_content = base_sugar + np.random.uniform(-1, 1)
                elif anomaly_type == 'humidity_low':
                    temperature = base_temp + np.random.uniform(-1, 1)
                    humidity = base_humidity - np.random.uniform(15, 25)
                    sugar_content = base_sugar + np.random.uniform(-1, 1)
                elif anomaly_type == 'sugar_drop':
                    temperature = base_temp + np.random.uniform(-1, 1)
                    humidity = base_humidity + np.random.uniform(-5, 5)
                    sugar_content = base_sugar - np.random.uniform(5, 8)
                else:  # sugar_stuck
                    temperature = base_temp + np.random.uniform(-1, 1)
                    humidity = base_humidity + np.random.uniform(-5, 5)
                    sugar_content = base_sugar + np.random.uniform(3, 6)
            else:
                temperature = base_temp + np.random.uniform(-1, 1)
                humidity = base_humidity + np.random.uniform(-5, 5)
                sugar_content = base_sugar + np.random.uniform(-1, 1)
            
            # Ensure values are within physical limits
            temperature = max(5, min(40, temperature))
            humidity = max(30, min(95, humidity))
            sugar_content = max(0, min(25, sugar_content))
            
            data.append({
                'batch_id': batch_id,
                'timestamp': timestamp.isoformat(),
                'batch_start': batch_start.isoformat(),
                'temperature': round(temperature, 2),
                'humidity': round(humidity, 2),
                'sugar_content': round(sugar_content, 2),
                'anomaly': 1 if is_anomaly else 0,
                'fermentation_stage': current_status
            })
    
    df = pd.DataFrame(data)
    print(f"Generated {total_readings} readings with {anomaly_count} anomalies ({anomaly_count/total_readings:.1%})")

# Ensure proper data types
df['timestamp'] = pd.to_datetime(df['timestamp'])
df['batch_start'] = pd.to_datetime(df['batch_start'])

# Add temporal features for better anomaly detection
df['temp_change_rate'] = df.groupby('batch_id')['temperature'].diff().abs().fillna(0)
df['humidity_change_rate'] = df.groupby('batch_id')['humidity'].diff().abs().fillna(0)
df['sugar_change_rate'] = df.groupby('batch_id')['sugar_content'].diff().abs().fillna(0)

# Add time-based features
df['hour_of_day'] = df['timestamp'].dt.hour
df['elapsed_hours'] = (df['timestamp'] - df['batch_start']).dt.total_seconds() / 3600

# Save prepared data
df.to_csv(OUTPUT_PATH, index=False)
print(f"Prepared fermentation data saved to {OUTPUT_PATH}")