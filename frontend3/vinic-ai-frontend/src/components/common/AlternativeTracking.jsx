import React, { useState } from 'react';
import { MapPin, Phone, Camera, Clock, Navigation, Smartphone, Wifi, MessageSquare } from 'lucide-react';

const AlternativeTracking = ({ delivery }) => {
  const [trackingMethod, setTrackingMethod] = useState('gps');

  const trackingMethods = {
    gps: {
      name: 'GPS Tracking',
      icon: Navigation,
      description: 'Real-time location via GPS coordinates',
      implementation: (
        <div className="space-y-3">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Current Location</h4>
            <p className="text-sm">Lat: -1.9441, Lon: 30.0619</p>
            <p className="text-sm text-gray-600">Last updated: 2 minutes ago</p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Route Progress</h4>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div className="bg-green-500 h-3 rounded-full" style={{width: '65%'}}></div>
            </div>
            <p className="text-sm mt-1">65% complete - 2.5 hours remaining</p>
          </div>
        </div>
      )
    },
    sms: {
      name: 'SMS Updates',
      icon: MessageSquare,
      description: 'Driver sends SMS at checkpoints',
      implementation: (
        <div className="space-y-3">
          <div className="bg-yellow-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">SMS Checkpoints</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>✅ Departed Kigali</span>
                <span className="text-gray-500">09:30 AM</span>
              </div>
              <div className="flex justify-between">
                <span>✅ Passed Musanze</span>
                <span className="text-gray-500">11:15 AM</span>
              </div>
              <div className="flex justify-between">
                <span>🚛 En route to Kampala</span>
                <span className="text-gray-500">12:45 PM</span>
              </div>
            </div>
          </div>
        </div>
      )
    },
    photo: {
      name: 'Photo Proof',
      icon: Camera,
      description: 'Driver uploads photos at key locations',
      implementation: (
        <div className="space-y-3">
          <div className="bg-purple-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Photo Updates</h4>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-gray-200 h-20 rounded flex items-center justify-center text-xs">
                📸 Departure Photo
              </div>
              <div className="bg-gray-200 h-20 rounded flex items-center justify-center text-xs">
                📸 Border Crossing
              </div>
            </div>
            <p className="text-sm mt-2 text-gray-600">Last photo: Border checkpoint - 1 hour ago</p>
          </div>
        </div>
      )
    },
    call: {
      name: 'Phone Check-ins',
      icon: Phone,
      description: 'Scheduled calls with driver',
      implementation: (
        <div className="space-y-3">
          <div className="bg-orange-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Call Schedule</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>✅ Morning check-in</span>
                <span className="text-gray-500">10:00 AM</span>
              </div>
              <div className="flex justify-between">
                <span>⏰ Midday check-in</span>
                <span className="text-orange-600">2:00 PM (Due)</span>
              </div>
              <div className="flex justify-between">
                <span>⏳ Evening check-in</span>
                <span className="text-gray-500">6:00 PM</span>
              </div>
            </div>
          </div>
        </div>
      )
    },
    qr: {
      name: 'QR Code Scanning',
      icon: Smartphone,
      description: 'Scan QR codes at delivery points',
      implementation: (
        <div className="space-y-3">
          <div className="bg-indigo-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">QR Checkpoints</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>✅ Warehouse QR</span>
                <span className="text-gray-500">Scanned</span>
              </div>
              <div className="flex justify-between">
                <span>⏳ Border QR</span>
                <span className="text-gray-500">Pending</span>
              </div>
              <div className="flex justify-between">
                <span>⏳ Destination QR</span>
                <span className="text-gray-500">Pending</span>
              </div>
            </div>
          </div>
        </div>
      )
    },
    beacon: {
      name: 'Bluetooth Beacons',
      icon: Wifi,
      description: 'Automatic detection at key locations',
      implementation: (
        <div className="space-y-3">
          <div className="bg-teal-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Beacon Detection</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>📡 Warehouse Beacon</span>
                <span className="text-green-600">Detected</span>
              </div>
              <div className="flex justify-between">
                <span>📡 Highway Beacon</span>
                <span className="text-blue-600">In Range</span>
              </div>
              <div className="flex justify-between">
                <span>📡 Destination Beacon</span>
                <span className="text-gray-500">Out of Range</span>
              </div>
            </div>
          </div>
        </div>
      )
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 border">
      <h3 className="text-lg font-semibold mb-4">Alternative Tracking Methods</h3>
      
      {/* Method Selection */}
      <div className="grid grid-cols-3 gap-2 mb-6">
        {Object.entries(trackingMethods).map(([key, method]) => {
          const Icon = method.icon;
          return (
            <button
              key={key}
              onClick={() => setTrackingMethod(key)}
              className={`p-3 rounded-lg border-2 transition-all ${
                trackingMethod === key
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Icon className="w-5 h-5 mx-auto mb-1" />
              <div className="text-xs font-medium">{method.name}</div>
            </button>
          );
        })}
      </div>

      {/* Selected Method Details */}
      <div className="border-t pt-4">
        <div className="flex items-center space-x-2 mb-3">
          {React.createElement(trackingMethods[trackingMethod].icon, { className: "w-5 h-5 text-blue-600" })}
          <h4 className="font-semibold">{trackingMethods[trackingMethod].name}</h4>
        </div>
        <p className="text-sm text-gray-600 mb-4">{trackingMethods[trackingMethod].description}</p>
        {trackingMethods[trackingMethod].implementation}
      </div>

      {/* Implementation Options */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h5 className="font-semibold mb-2">Quick Implementation</h5>
        <div className="text-sm space-y-1">
          <p>• <strong>Low-tech:</strong> SMS updates, phone calls</p>
          <p>• <strong>Medium-tech:</strong> Photo uploads, QR codes</p>
          <p>• <strong>High-tech:</strong> GPS tracking, Bluetooth beacons</p>
        </div>
      </div>
    </div>
  );
};

export default AlternativeTracking;