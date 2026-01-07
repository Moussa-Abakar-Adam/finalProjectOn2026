from django.core.management.base import BaseCommand
from logistics.models import Driver, Vehicle

class Command(BaseCommand):
    help = 'Seed initial logistics data'

    def handle(self, *args, **options):
        # Create drivers
        drivers_data = [
            {'name': 'John Mukamana', 'phone': '+250788123456', 'license_number': 'RW001234'},
            {'name': 'Sarah Uwimana', 'phone': '+250788234567', 'license_number': 'RW002345'},
            {'name': 'David Nkurunziza', 'phone': '+250788345678', 'license_number': 'RW003456'},
            {'name': 'Grace Mutesi', 'phone': '+250788456789', 'license_number': 'RW004567'},
        ]
        
        for driver_data in drivers_data:
            driver, created = Driver.objects.get_or_create(
                name=driver_data['name'],
                defaults=driver_data
            )
            if created:
                self.stdout.write(f'Created driver: {driver.name}')
        
        # Create vehicles
        vehicles_data = [
            {'name': 'Truck-001', 'vehicle_type': 'truck', 'capacity': 1000, 'cost_per_km': 0.8},
            {'name': 'Van-001', 'vehicle_type': 'van', 'capacity': 500, 'cost_per_km': 0.6},
            {'name': 'ColdTruck-001', 'vehicle_type': 'cold-truck', 'capacity': 800, 'cost_per_km': 1.2},
            {'name': 'Truck-002', 'vehicle_type': 'truck', 'capacity': 1200, 'cost_per_km': 0.9},
        ]
        
        for vehicle_data in vehicles_data:
            vehicle, created = Vehicle.objects.get_or_create(
                name=vehicle_data['name'],
                defaults=vehicle_data
            )
            if created:
                self.stdout.write(f'Created vehicle: {vehicle.name}')
        
        self.stdout.write(self.style.SUCCESS('Successfully seeded logistics data'))