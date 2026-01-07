import React, { useState } from 'react';
import { Navigation, Phone, MessageSquare, MapPin, AlertTriangle } from 'lucide-react';

const GPSTracking = ({ shipments = [] }) => {
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [gpsAvailable, setGpsAvailable] = useState(true);
  
  // Include all shipments for tracking - PENDING (ready to ship), DISPATCHED, IN_TRANSIT
  const activeShipments = shipments.filter(s => ['PENDING', 'DISPATCHED', 'IN_TRANSIT', 'PROCESSING', 'SHIPPED'].includes(s.status));
  
  // Also get ready to ship orders from props if available
  const readyToShipCount = shipments.filter(s => s.status === 'PENDING').length;

  const fallbackMethods = [
    {
      name: 'SMS Location Updates',
      icon: MessageSquare,
      description: 'Driver texts city/landmark every 2 hours',
      example: 'SMS: "Passed Musanze, heading to Kampala border - 2:30 PM"'
    },
    {
      name: 'Phone Check-ins',
      icon: Phone,
      description: 'Call driver every 3 hours for location',
      example: 'Call: "Currently at Gatuna border, 1 hour delay due to customs"'
    },
    {
      name: 'Landmark Updates',
      icon: MapPin,
      description: 'Report major cities/checkpoints passed',
      example: 'Checkpoint: Kigali → Musanze → Gatuna → Kampala'
    }
  ];

  if (activeShipments.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 border text-center">
        <Navigation className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Shipments</h3>
        <p className="text-gray-500">Create and dispatch orders to track with GPS</p>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      {/* Shipment Selection */}
      <div className="bg-white rounded-xl shadow-lg p-6 border">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Select Shipment to Track</h3>
          <div className="flex items-center space-x-4 text-sm">
            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full">
              In Transit: {activeShipments.filter(s => s.status === 'IN_TRANSIT').length}
            </span>
            <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full">
              Ready to Ship: {activeShipments.filter(s => ['PENDING', 'PROCESSING'].includes(s.status)).length}
            </span>
          </div>
        </div>
        <div className="grid gap-3">
          {activeShipments.map(shipment => (
            <button
              key={shipment.id}
              onClick={() => setSelectedShipment(shipment)}
              className={`p-4 border rounded-lg text-left transition-all ${
                selectedShipment?.id === shipment.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-medium">{shipment.tracking_number}</h4>
                <span className={`px-2 py-1 rounded-full text-xs ${
                  shipment.status === 'IN_TRANSIT' ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {shipment.status}
                </span>
              </div>
              <p className="text-sm text-gray-600">Order #{shipment.order_id} • {shipment.supplier_name}</p>
            </button>
          ))}
        </div>
      </div>
      
      {/* GPS Tracking Display */}
      {selectedShipment && (
        <div className="bg-white rounded-xl shadow-lg p-6 border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Delivery Tracking - {selectedShipment.tracking_number}</h3>
            <button
              onClick={() => setGpsAvailable(!gpsAvailable)}
              className={`px-3 py-1 rounded-full text-sm ${
                gpsAvailable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}
            >
              {gpsAvailable ? '📍 Map View' : '📋 List View'}
            </button>
          </div>

          {/* Simple Route Display */}
          <div className="bg-gray-50 p-6 rounded-lg mb-6">
            <h4 className="font-semibold mb-4 flex items-center">
              <Navigation className="w-5 h-5 mr-2 text-blue-600" />
              Delivery Route - {selectedShipment.tracking_number}
            </h4>
            
            {/* Route Arrow Display */}
            <div className="flex items-center justify-between bg-white p-6 rounded-lg">
              {/* Source */}
              <div className="text-center">
                <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white text-2xl mb-3">
                  🏭
                </div>
                <h5 className="font-semibold text-green-700">SOURCE</h5>
                <p className="text-sm font-medium">Vinic AI Warehouse</p>
                <p className="text-xs text-gray-600">Kigali, Rwanda</p>
              </div>
              
              {/* Arrow */}
              <div className="flex-1 flex items-center justify-center">
                <div className="flex items-center space-x-2">
                  <div className="h-1 bg-blue-500 flex-1 rounded"></div>
                  <div className="text-blue-500 text-2xl">→</div>
                  <div className="h-1 bg-blue-500 flex-1 rounded"></div>
                </div>
              </div>
              
              {/* Destination */}
              <div className="text-center">
                <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center text-white text-2xl mb-3">
                  🎯
                </div>
                <h5 className="font-semibold text-red-700">DESTINATION</h5>
                <p className="text-sm font-medium">{selectedShipment.supplier_name}</p>
                <p className="text-xs text-gray-600">Order #{selectedShipment.order_id}</p>
              </div>
            </div>
            
            {/* Status Info */}
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="font-medium">Status: {selectedShipment.status}</span>
                <span className="text-sm text-gray-600">
                  Expected: {new Date(selectedShipment.expected_delivery_date).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
          
          {/* Route Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <MapPin className="w-5 h-5 text-green-600" />
                <h4 className="font-semibold">From</h4>
              </div>
              <p className="text-sm font-medium">Vinic AI Warehouse</p>
              <p className="text-sm text-gray-600">Kigali, Rwanda</p>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <Navigation className="w-5 h-5 text-blue-600" />
                <h4 className="font-semibold">Route</h4>
              </div>
              <p className="text-sm font-medium">Distance: ~380 km</p>
              <p className="text-sm text-gray-600">Est. Time: 6-8 hours</p>
            </div>
            
            <div className="bg-red-50 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <MapPin className="w-5 h-5 text-red-600" />
                <h4 className="font-semibold">To</h4>
              </div>
              <p className="text-sm font-medium">{selectedShipment.supplier_name}</p>
              <p className="text-sm text-gray-600">Order #{selectedShipment.order_id}</p>
            </div>
          </div>
          
          {gpsAvailable ? (
            <div className="space-y-4">
              {/* Find My Style Map */}
              <div className="bg-black rounded-2xl p-6 text-white">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-lg">Find My Delivery</h4>
                  <div className="flex items-center space-x-2">
                    <div className="text-xs bg-green-500 px-2 py-1 rounded-full">
                      Live
                    </div>
                    <div className="text-xs text-gray-400">
                      {selectedShipment.status === 'IN_TRANSIT' ? 'Moving' : 'Stationary'}
                    </div>
                  </div>
                </div>
                
                {/* Road Map Area */}
                <div className="relative bg-gray-900 rounded-xl h-64 overflow-hidden">
                  {/* Background Streets */}
                  <svg className="absolute inset-0 w-full h-full">
                    {/* Main Roads */}
                    <path d="M 0 50 L 320 50" stroke="#374151" strokeWidth="4" />
                    <path d="M 0 120 L 320 120" stroke="#374151" strokeWidth="6" />
                    <path d="M 0 180 L 320 180" stroke="#374151" strokeWidth="4" />
                    <path d="M 60 0 L 60 256" stroke="#374151" strokeWidth="4" />
                    <path d="M 150 0 L 150 256" stroke="#374151" strokeWidth="6" />
                    <path d="M 240 0 L 240 256" stroke="#374151" strokeWidth="4" />
                    
                    {/* Secondary Streets */}
                    <path d="M 0 80 L 200 80" stroke="#4B5563" strokeWidth="2" />
                    <path d="M 100 0 L 100 150" stroke="#4B5563" strokeWidth="2" />
                    <path d="M 200 60 L 320 60" stroke="#4B5563" strokeWidth="2" />
                    <path d="M 180 100 L 180 256" stroke="#4B5563" strokeWidth="2" />
                    
                    {/* Highway Route */}
                    <path 
                      d="M 60 50 L 150 50 L 150 120 L 240 120 L 240 180 L 280 180" 
                      stroke="#3B82F6" 
                      strokeWidth="3" 
                      fill="none"
                      strokeDasharray="6,3"
                    />
                  </svg>
                  
                  {/* Buildings/Landmarks */}
                  <div className="absolute top-8 left-12 w-8 h-6 bg-gray-600 rounded-sm"></div>
                  <div className="absolute top-12 left-24 w-6 h-8 bg-gray-600 rounded-sm"></div>
                  <div className="absolute top-16 left-40 w-10 h-6 bg-gray-600 rounded-sm"></div>
                  <div className="absolute bottom-16 right-20 w-8 h-8 bg-gray-600 rounded-sm"></div>
                  <div className="absolute bottom-8 right-8 w-6 h-10 bg-gray-600 rounded-sm"></div>
                  
                  {/* Source Pin - Warehouse */}
                  <div className="absolute top-11 left-14">
                    <div className="relative">
                      <div className="w-6 h-6 bg-blue-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                      <div className="absolute -bottom-6 -left-6 bg-black/80 px-2 py-1 rounded text-xs whitespace-nowrap">
                        Kigali
                      </div>
                    </div>
                  </div>
                  
                  {/* Destination Pin */}
                  <div className="absolute bottom-4 right-10">
                    <div className="relative">
                      <div className="w-6 h-6 bg-red-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                      <div className="absolute -bottom-6 -right-2 bg-black/80 px-2 py-1 rounded text-xs whitespace-nowrap">
                        Destination
                      </div>
                    </div>
                  </div>
                  
                  {/* Current Location (only if in transit) */}
                  {selectedShipment.status === 'IN_TRANSIT' && (
                    <div className="absolute top-28 left-36">
                      <div className="relative">
                        <div className="w-4 h-4 bg-green-400 rounded-full animate-pulse shadow-lg border-2 border-white"></div>
                        <div className="absolute w-8 h-8 bg-green-400/30 rounded-full -top-2 -left-2 animate-ping"></div>
                        <div className="absolute -bottom-6 -left-4 bg-black/80 px-2 py-1 rounded text-xs whitespace-nowrap">
                          En Route
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Street Labels */}
                  <div className="absolute top-2 left-16 text-xs text-gray-400">KN 5 Rd</div>
                  <div className="absolute top-32 left-2 text-xs text-gray-400">KG 7 Ave</div>
                  <div className="absolute bottom-2 right-16 text-xs text-gray-400">Main St</div>
                </div>
                
                {/* Delivery Info */}
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-300">Tracking</span>
                    <span className="font-mono text-sm">{selectedShipment.tracking_number}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-300">Status</span>
                    <span className={`text-sm px-2 py-1 rounded ${
                      selectedShipment.status === 'IN_TRANSIT' ? 'bg-green-500/20 text-green-400' :
                      selectedShipment.status === 'DISPATCHED' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-blue-500/20 text-blue-400'
                    }`}>
                      {selectedShipment.status}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-300">Expected</span>
                    <span className="text-sm">{new Date(selectedShipment.expected_delivery_date).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <div className="flex items-center space-x-2 mb-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600" />
                  <h4 className="font-semibold text-yellow-800">GPS Not Available</h4>
                </div>
                <p className="text-sm text-yellow-700">Use these backup tracking methods:</p>
              </div>

              {fallbackMethods.map((method, index) => {
                const Icon = method.icon;
                return (
                  <div key={index} className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <Icon className="w-5 h-5 text-blue-600" />
                      <h4 className="font-semibold">{method.name}</h4>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{method.description}</p>
                    <div className="bg-white p-2 rounded text-sm font-mono">
                      {method.example}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GPSTracking;