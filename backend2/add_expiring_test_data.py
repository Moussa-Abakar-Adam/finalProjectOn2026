#!/usr/bin/env python
"""
Script to add test raw materials with expiration dates for testing expiration tracking
Run this from the Django project root: python add_expiring_test_data.py
"""

import os
import sys
import django
from datetime import date, timedelta

# Setup Django
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'vinicai.settings')
django.setup()

from inventory.models import RawMaterial, RawMaterialType, Supplier

def create_test_data():
    """Create test raw materials with various expiration dates"""
    
    # Get or create a supplier
    supplier, created = Supplier.objects.get_or_create(
        name="Test Supplier for Expiration",
        defaults={
            'contact_person': 'Test Contact',
            'email': 'test@example.com',
            'phone': '123-456-7890',
            'address': 'Test Address',
            'reliability_score': 85.0,
            'delivery_time': 7
        }
    )
    
    # Get or create material types
    material_types = []
    for name, unit, shelf_life in [
        ('Test Grapes', 'kg', 30),
        ('Test Yeast', 'packets', 180),
        ('Test Sugar', 'kg', 365),
        ('Test Preservatives', 'bottles', 90)
    ]:
        material_type, created = RawMaterialType.objects.get_or_create(
            name=name,
            defaults={'unit': unit, 'shelf_life': shelf_life}
        )
        material_types.append(material_type)
    
    # Create test materials with different expiration scenarios
    test_materials = [
        # Expired (should show as critical)
        {
            'material_type': material_types[0],
            'quantity': 50.0,
            'unit_cost': 5.00,
            'expiration_date': date.today() - timedelta(days=5),
            'optimal_quantity': 100.0
        },
        # Expiring in 3 days (critical)
        {
            'material_type': material_types[1],
            'quantity': 25.0,
            'unit_cost': 15.00,
            'expiration_date': date.today() + timedelta(days=3),
            'optimal_quantity': 50.0
        },
        # Expiring in 10 days (warning)
        {
            'material_type': material_types[2],
            'quantity': 75.0,
            'unit_cost': 2.50,
            'expiration_date': date.today() + timedelta(days=10),
            'optimal_quantity': 150.0
        },
        # Expiring in 25 days (info)
        {
            'material_type': material_types[3],
            'quantity': 30.0,
            'unit_cost': 8.00,
            'expiration_date': date.today() + timedelta(days=25),
            'optimal_quantity': 60.0
        },
        # Not expiring soon (should not trigger alert)
        {
            'material_type': material_types[0],
            'quantity': 100.0,
            'unit_cost': 5.00,
            'expiration_date': date.today() + timedelta(days=60),
            'optimal_quantity': 200.0
        }
    ]
    
    created_materials = []
    for material_data in test_materials:
        material = RawMaterial.objects.create(
            supplier=supplier,
            **material_data
        )
        created_materials.append(material)
        print(f"Created: {material.material_type.name} - Expires: {material.expiration_date}")
    
    print(f"\nCreated {len(created_materials)} test materials with expiration dates")
    print("Now run the AI Analysis in the inventory dashboard to see expiration alerts!")
    
    return created_materials

if __name__ == "__main__":
    create_test_data()