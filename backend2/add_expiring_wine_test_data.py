#!/usr/bin/env python
"""
Script to add test wine products with expiration dates for testing expiration tracking
Run this from the Django project root: python add_expiring_wine_test_data.py
"""

import os
import sys
import django
from datetime import date, timedelta

# Setup Django
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'vinicai.settings')
django.setup()

from inventory.models import WineProduct

def create_test_wine_products():
    """Create test wine products with various expiration dates"""
    
    # Create test wine products with different expiration scenarios
    test_wines = [
        # Expired wine (should show as critical)
        {
            'name': 'Vintage Cabernet Sauvignon',
            'wine_type': 'RD',
            'vintage': 2018,
            'quantity': 120,
            'unit_price': 45.99,
            'min_stock_level': 50,
            'expiration_date': date.today() - timedelta(days=10),
        },
        # Expiring in 5 days (critical)
        {
            'name': 'Premium Chardonnay',
            'wine_type': 'WT',
            'vintage': 2021,
            'quantity': 85,
            'unit_price': 32.50,
            'min_stock_level': 40,
            'expiration_date': date.today() + timedelta(days=5),
        },
        # Expiring in 12 days (warning)
        {
            'name': 'Estate Pinot Noir',
            'wine_type': 'RD',
            'vintage': 2020,
            'quantity': 95,
            'unit_price': 52.00,
            'min_stock_level': 30,
            'expiration_date': date.today() + timedelta(days=12),
        },
        # Expiring in 28 days (info)
        {
            'name': 'Rosé de Provence',
            'wine_type': 'RS',
            'vintage': 2022,
            'quantity': 150,
            'unit_price': 28.75,
            'min_stock_level': 60,
            'expiration_date': date.today() + timedelta(days=28),
        },
        # Expiring in 45 days (should not trigger alert)
        {
            'name': 'Champagne Brut',
            'wine_type': 'SP',
            'vintage': 2019,
            'quantity': 75,
            'unit_price': 89.99,
            'min_stock_level': 25,
            'expiration_date': date.today() + timedelta(days=45),
        },
        # Not expiring soon (should not trigger alert)
        {
            'name': 'Reserve Merlot',
            'wine_type': 'RD',
            'vintage': 2021,
            'quantity': 200,
            'unit_price': 38.50,
            'min_stock_level': 80,
            'expiration_date': date.today() + timedelta(days=365),
        }
    ]
    
    created_wines = []
    for wine_data in test_wines:
        wine = WineProduct.objects.create(**wine_data)
        created_wines.append(wine)
        print(f"Created: {wine.name} ({wine.get_wine_type_display()} {wine.vintage}) - Expires: {wine.expiration_date}")
    
    print(f"\nCreated {len(created_wines)} test wine products with expiration dates")
    print("Now run the AI Analysis in the inventory dashboard to see expiration alerts!")
    
    return created_wines

if __name__ == "__main__":
    create_test_wine_products()