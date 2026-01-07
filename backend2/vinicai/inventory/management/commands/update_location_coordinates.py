# management/commands/update_location_coordinates.py
from django.core.management.base import BaseCommand
from inventory.models import Location
from inventory.utils.geocoding import geocoding_service

class Command(BaseCommand):
    help = 'Update coordinates for all locations without coordinates'
    
    def handle(self, *args, **options):
        locations = Location.objects.filter(coordinates__isnull=True)
        
        for location in locations:
            self.stdout.write(f"Processing {location.name}...")
            coordinates = geocoding_service.geocode_address(location.address)
            
            if coordinates:
                location.coordinates = coordinates
                location.save()
                self.stdout.write(f"Updated coordinates for {location.name}")
            else:
                self.stdout.write(f"Could not geocode {location.name}")