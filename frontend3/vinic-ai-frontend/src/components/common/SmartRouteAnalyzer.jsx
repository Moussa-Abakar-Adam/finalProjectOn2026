import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import AddressDropdown from './AddressDropdown';
import SmartRouteInfo from './SmartRouteInfo';

const SmartRouteAnalyzer = () => {
  const [routeForm, setRouteForm] = useState({
    destination: '',
    vehicleType: 'truck',
    priority: 'normal'
  });

  const handleInputChange = (field, value) => {
    setRouteForm({ ...routeForm, [field]: value });
  };

  return (
    <div className="bg-white border rounded-lg p-4">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Smart Route Analyzer</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Destination</label>
            <AddressDropdown
              value={routeForm.destination}
              onChange={(value) => handleInputChange('destination', value)}
              placeholder="Select destination..."
              className="w-full"
              showCountryFlags={true}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle</label>
              <select
                value={routeForm.vehicleType}
                onChange={(e) => handleInputChange('vehicleType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="truck">Truck</option>
                <option value="van">Van</option>
                <option value="cold-truck">Cold Truck</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                value={routeForm.priority}
                onChange={(e) => handleInputChange('priority', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
                <option value="high-value">High-Value</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          {routeForm.destination ? (
            <SmartRouteInfo
              origin="Kigali"
              destination={routeForm.destination}
              vehicleType={routeForm.vehicleType}
              priority={routeForm.priority}
            />
          ) : (
            <div className="bg-gray-50 rounded-lg p-6 text-center">
              <MapPin className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500">Select destination to see route analysis</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SmartRouteAnalyzer;