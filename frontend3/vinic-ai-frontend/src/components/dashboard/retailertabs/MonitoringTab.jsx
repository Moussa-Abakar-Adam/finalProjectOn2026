import React, { useState, useEffect } from 'react';
import { Truck, MapPin, Clock, AlertTriangle, CheckCircle, Radio, Eye, RefreshCw } from 'lucide-react';

const MonitoringTab = () => {
  const [deliveries, setDeliveries] = useState([]);
  const [channels, setChannels] = useState([]);
  const [isLive, setIsLive] = useState(true);

  // Simulate real-time data updates
  useEffect(() => {
    const generateMockData = () => {
      const mockDeliveries = [
        {
          id: 'DEL001',
          supplier: 'Vineyard Premium',
          product: 'Cabernet Sauvignon 2020',
          quantity: 120,
          status: 'IN_TRANSIT',
          currentLocation: 'Kigali - Nyamirambo',
          destination: 'Musanze Distribution Center',
          estimatedArrival: new Date(Date.now() + 2 * 60 * 60 * 1000),
          progress: 65,
          vehicle: 'RW-001-TRK',
          driver: 'Jean Baptiste',
          lastUpdate: new Date()
        },
        {
          id: 'DEL002',
          supplier: 'East African Wines',
          product: 'Merlot Collection',
          quantity: 80,
          status: 'DELIVERED',
          currentLocation: 'Kigali Warehouse',
          destination: 'Kigali Warehouse',
          estimatedArrival: new Date(Date.now() - 30 * 60 * 1000),
          progress: 100,
          vehicle: 'RW-002-VAN',
          driver: 'Marie Claire',
          lastUpdate: new Date(Date.now() - 15 * 60 * 1000)
        },
        {
          id: 'DEL003',
          supplier: 'Mountain Valley Vintners',
          product: 'Pinot Noir Reserve',
          quantity: 200,
          status: 'DELAYED',
          currentLocation: 'Huye - Border Checkpoint',
          destination: 'Kampala Distribution Hub',
          estimatedArrival: new Date(Date.now() + 5 * 60 * 60 * 1000),
          progress: 45,
          vehicle: 'UG-003-TRK',
          driver: 'Samuel Mukasa',
          lastUpdate: new Date(Date.now() - 45 * 60 * 1000)
        }
      ];

      const mockChannels = [
        {
          id: 'CH001',
          name: 'Kigali Central Distribution',
          type: 'WAREHOUSE',
          status: 'ACTIVE',
          capacity: 5000,
          currentStock: 3200,
          activeDeliveries: 3,
          location: 'Kigali, Rwanda',
          lastActivity: new Date(Date.now() - 10 * 60 * 1000)
        },
        {
          id: 'CH002',
          name: 'Kampala Regional Hub',
          type: 'DISTRIBUTION_CENTER',
          status: 'ACTIVE',
          capacity: 8000,
          currentStock: 6100,
          activeDeliveries: 5,
          location: 'Kampala, Uganda',
          lastActivity: new Date(Date.now() - 5 * 60 * 1000)
        },
        {
          id: 'CH003',
          name: 'Nairobi Express Route',
          type: 'TRANSIT_HUB',
          status: 'MAINTENANCE',
          capacity: 3000,
          currentStock: 0,
          activeDeliveries: 0,
          location: 'Nairobi, Kenya',
          lastActivity: new Date(Date.now() - 2 * 60 * 60 * 1000)
        }
      ];

      setDeliveries(mockDeliveries);
      setChannels(mockChannels);
    };

    generateMockData();
    
    const interval = setInterval(() => {
      if (isLive) {
        setDeliveries(prev => prev.map(delivery => ({
          ...delivery,
          progress: delivery.status === 'IN_TRANSIT' ? 
            Math.min(100, delivery.progress + Math.random() * 5) : delivery.progress,
          lastUpdate: new Date()
        })));
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [isLive]);

  const getStatusColor = (status) => {
    const colors = {
      'IN_TRANSIT': 'bg-blue-100 text-blue-800 border-blue-200',
      'DELIVERED': 'bg-green-100 text-green-800 border-green-200',
      'DELAYED': 'bg-red-100 text-red-800 border-red-200',
      'PENDING': 'bg-yellow-100 text-yellow-800 border-yellow-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getChannelStatusColor = (status) => {
    const colors = {
      'ACTIVE': 'bg-green-100 text-green-800',
      'MAINTENANCE': 'bg-yellow-100 text-yellow-800',
      'OFFLINE': 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Real-Time Monitoring</h2>
          <p className="text-gray-600 mt-1">Live tracking of deliveries and distribution channels</p>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setIsLive(!isLive)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              isLive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
            }`}
          >
            <Radio className={`w-4 h-4 ${isLive ? 'animate-pulse' : ''}`} />
            <span>{isLive ? 'Live' : 'Paused'}</span>
          </button>
          <button className="flex items-center space-x-2 px-4 py-2 bg-blue-100 text-blue-800 rounded-lg hover:bg-blue-200 transition-colors">
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Active Deliveries */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-xl font-semibold text-gray-900 flex items-center space-x-2">
            <Truck className="w-5 h-5 text-blue-600" />
            <span>Active Deliveries</span>
            <span className="px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
              {deliveries.filter(d => d.status === 'IN_TRANSIT').length} in transit
            </span>
          </h3>
        </div>
        
        <div className="p-6 space-y-4">
          {deliveries.map(delivery => (
            <div key={delivery.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="font-semibold text-gray-900">{delivery.id} - {delivery.product}</h4>
                  <p className="text-sm text-gray-600">Supplier: {delivery.supplier}</p>
                  <p className="text-sm text-gray-600">Driver: {delivery.driver} ({delivery.vehicle})</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(delivery.status)}`}>
                  {delivery.status.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-gray-500" />
                  <div>
                    <p className="text-sm font-medium">Current Location</p>
                    <p className="text-sm text-gray-600">{delivery.currentLocation}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-green-500" />
                  <div>
                    <p className="text-sm font-medium">Destination</p>
                    <p className="text-sm text-gray-600">{delivery.destination}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-blue-500" />
                  <div>
                    <p className="text-sm font-medium">ETA</p>
                    <p className="text-sm text-gray-600">{delivery.estimatedArrival.toLocaleTimeString()}</p>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Progress</span>
                  <span className="font-medium">{Math.round(delivery.progress)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${delivery.progress}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500">
                  Last updated: {delivery.lastUpdate.toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Distribution Channels */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-xl font-semibold text-gray-900 flex items-center space-x-2">
            <Eye className="w-5 h-5 text-green-600" />
            <span>Distribution Channels</span>
            <span className="px-2 py-1 bg-green-100 text-green-800 text-sm rounded-full">
              {channels.filter(c => c.status === 'ACTIVE').length} active
            </span>
          </h3>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {channels.map(channel => (
              <div key={channel.id} className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-semibold text-gray-900">{channel.name}</h4>
                    <p className="text-sm text-gray-600">{channel.type.replace('_', ' ')}</p>
                    <p className="text-sm text-gray-500">{channel.location}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getChannelStatusColor(channel.status)}`}>
                    {channel.status}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Capacity</span>
                    <span className="text-sm font-medium">{channel.capacity.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Current Stock</span>
                    <span className="text-sm font-medium">{channel.currentStock.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Active Deliveries</span>
                    <span className="text-sm font-medium">{channel.activeDeliveries}</span>
                  </div>
                  
                  {/* Capacity Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Utilization</span>
                      <span className="font-medium">{Math.round((channel.currentStock / channel.capacity) * 100)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${
                          (channel.currentStock / channel.capacity) > 0.8 ? 'bg-red-500' :
                          (channel.currentStock / channel.capacity) > 0.6 ? 'bg-yellow-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${(channel.currentStock / channel.capacity) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <p className="text-xs text-gray-500">
                    Last activity: {channel.lastActivity.toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonitoringTab;