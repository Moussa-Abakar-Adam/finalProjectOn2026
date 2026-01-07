# inventory/utils/geocoding.py
import requests
from django.conf import settings
import logging
from math import radians, sin, cos, sqrt, atan2

logger = logging.getLogger(__name__)

class GeocodingService:
    def __init__(self):
        self.api_key = getattr(settings, 'GEOCODING_API_KEY', None)
        self.provider = getattr(settings, 'GEOCODING_PROVIDER', 'nominatim')
    
    def geocode_address(self, address):
        """Convert address to coordinates (longitude, latitude)"""
        try:
            if self.provider == 'nominatim':
                return self._geocode_nominatim(address)
            elif self.provider == 'google':
                return self._geocode_google(address)
            elif self.provider == 'mapbox':
                return self._geocode_mapbox(address)
        except Exception as e:
            logger.error(f"Geocoding error: {str(e)}")
            return None
    
    def _geocode_nominatim(self, address):
        """Use OpenStreetMap Nominatim"""
        try:
            url = "https://nominatim.openstreetmap.org/search"
            params = {
                'q': f"{address}, Rwanda",
                'format': 'json',
                'limit': 1
            }
            
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            if data and len(data) > 0:
                return (float(data[0]['lon']), float(data[0]['lat']))
            return None
        except Exception as e:
            logger.error(f"Nominatim geocoding error: {str(e)}")
            return None
    
    def _geocode_google(self, address):
        """Use Google Maps Geocoding API"""
        url = "https://maps.googleapis.com/maps/api/geocode/json"
        params = {
            'address': f"{address}, Rwanda",
            'key': self.api_key
        }
        
        response = requests.get(url, params=params)
        data = response.json()
        
        if data['status'] == 'OK' and data['results']:
            location = data['results'][0]['geometry']['location']
            return (location['lng'], location['lat'])  # Return tuple instead of Point
        return None
    
    def _geocode_mapbox(self, address):
        """Use Mapbox Geocoding API"""
        url = f"https://api.mapbox.com/geocoding/v5/mapbox.places/{address}.json"
        params = {
            'access_token': self.api_key,
            'limit': 1,
            'country': 'rw'  # Limit to Rwanda
        }
        
        response = requests.get(url, params=params)
        data = response.json()
        
        if data['features']:
            coordinates = data['features'][0]['geometry']['coordinates']
            return tuple(coordinates)  # (longitude, latitude)
        return None
    
    def calculate_distance(self, coord1, coord2):
        """Calculate distance between two points using Haversine formula"""
        try:
            if self.provider == 'google' and self.api_key:
                return self._calculate_distance_google(coord1, coord2)
            else:
                # Fallback: Haversine formula for great-circle distance
                return self._haversine_distance(coord1, coord2)
        except Exception as e:
            logger.error(f"Distance calculation error: {str(e)}")
            return None
    
    def _calculate_distance_google(self, coord1, coord2):
        """Use Google Distance Matrix API"""
        url = "https://maps.googleapis.com/maps/api/distancematrix/json"
        params = {
            'origins': f"{coord1[1]},{coord1[0]}",  # lat,lon
            'destinations': f"{coord2[1]},{coord2[0]}",  # lat,lon
            'key': self.api_key,
            'units': 'metric'
        }
        
        response = requests.get(url, params=params)
        data = response.json()
        
        if data['status'] == 'OK' and data['rows'][0]['elements'][0]['status'] == 'OK':
            return data['rows'][0]['elements'][0]['distance']['value'] / 1000  # Convert to km
        return None
    
    def _haversine_distance(self, coord1, coord2):
        """Calculate great-circle distance between two points using Haversine formula"""
        # Convert decimal degrees to radians
        lon1, lat1, lon2, lat2 = map(radians, [
            coord1[0], coord1[1], 
            coord2[0], coord2[1]
        ])
        
        # Haversine formula
        dlon = lon2 - lon1
        dlat = lat2 - lat1
        a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
        c = 2 * atan2(sqrt(a), sqrt(1-a))
        r = 6371  # Radius of Earth in kilometers
        
        return c * r

# Singleton instance
geocoding_service = GeocodingService()