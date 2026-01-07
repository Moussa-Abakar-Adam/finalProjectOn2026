import React, { useState, useEffect } from 'react';
import { MapPin, Clock, DollarSign, Truck, AlertTriangle, CheckCircle, Navigation, Globe, Zap } from 'lucide-react';
import { LogisticsAPI } from '../../api/logisticsAPI';

const SmartRouteInfo = ({ origin = 'Kigali', destination, vehicleType = 'truck', priority = 'normal', quantity = 1, productValue = 0 }) => {
  const [routeData, setRouteData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (destination && destination !== '') {
      fetchRouteData();
    }
  }, [destination, vehicleType, priority, quantity]);

  const fetchRouteData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await LogisticsAPI.predictETA(origin, destination, vehicleType, priority);
      setRouteData(data);
    } catch (err) {
      setError(err.message);
      console.error('Route prediction error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!destination) {
    return (
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div className="flex items-center space-x-2 text-gray-500">
          <MapPin className="w-5 h-5" />
          <span>Select a destination to see AI route optimization</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
        <div className="flex items-center space-x-2 text-blue-600">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
          <span>🤖 AI calculating optimal route...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 rounded-lg p-4 border border-red-200">
        <div className="flex items-center space-x-2 text-red-600">
          <AlertTriangle className="w-5 h-5" />
          <span>Error calculating route: {error}</span>
        </div>
      </div>
    );
  }

  if (!routeData) {
    return null;
  }

  const getVehicleIcon = (type) => {
    switch (type) {
      case 'cold-truck': return '❄️';
      case 'van': return '🚐';
      default: return '🚛';
    }
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 90) return 'text-green-600 bg-green-100';
    if (confidence >= 75) return 'text-blue-600 bg-blue-100';
    if (confidence >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const isRealData = routeData.confidence >= 85 && routeData.destination_country !== 'Unknown';

  return (
    <div className="bg-white border rounded-lg p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-medium text-gray-900">Route Analysis</h4>
        <span className={`px-2 py-1 rounded text-xs ${getConfidenceColor(routeData.confidence)}`}>
          {routeData.confidence}% Confidence
        </span>
      </div>

      {/* Data Source */}
      <div className="mb-4 p-2 bg-gray-50 rounded text-sm">
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Data Source:</span>
          <span className={isRealData ? 'text-green-600' : 'text-yellow-600'}>
            {isRealData ? '✅ Real EAC Data' : '⚠️ Estimated'}
          </span>
        </div>
      </div>

      {/* Route Information */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <div className="text-center p-3 bg-gray-50 rounded">
          <div className="text-lg font-semibold text-blue-600">{routeData.estimated_hours}h</div>
          <div className="text-sm text-gray-600">Delivery Time</div>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded">
          <div className="text-lg font-semibold text-green-600">${routeData.estimated_cost}</div>
          <div className="text-sm text-gray-600">Cost</div>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded">
          <div className="text-lg font-semibold text-purple-600">{routeData.distance_km}km</div>
          <div className="text-sm text-gray-600">Distance</div>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded">
          <div className="text-lg font-semibold text-orange-600">{getVehicleIcon(vehicleType)}</div>
          <div className="text-sm text-gray-600">{vehicleType}</div>
        </div>
      </div>

      {/* Route Details */}
      {routeData.destination_country && (
        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
          <div>
            <span className="text-gray-600">Country:</span>
            <div className="font-medium">{routeData.destination_country}</div>
          </div>
          {routeData.cross_border_delay > 0 && (
            <div>
              <span className="text-gray-600">Border Delay:</span>
              <div className="font-medium text-orange-600">{routeData.cross_border_delay}h</div>
            </div>
          )}
        </div>
      )}



      {/* Summary */}
      <div className="p-3 bg-gray-50 rounded text-sm">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-gray-600">Arrival:</span>
            <div className="font-medium">
              {new Date(Date.now() + routeData.estimated_hours * 60 * 60 * 1000).toLocaleDateString()}
            </div>
          </div>
          <div>
            <span className="text-gray-600">Total Cost:</span>
            <div className="font-medium">${(productValue + routeData.estimated_cost).toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SmartRouteInfo;