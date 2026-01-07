import React, { useState } from 'react';
import { Search, Package, MapPin, Clock, CheckCircle } from 'lucide-react';

const TrackingSearch = ({ shipments = [] }) => {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searching, setSearching] = useState(false);

  const handleSearch = () => {
    if (!trackingNumber.trim()) {
      alert('Please enter a tracking number');
      return;
    }

    setSearching(true);
    
    // Search in shipments by tracking number
    const found = shipments.find(shipment => 
      shipment.tracking_number && 
      shipment.tracking_number.toLowerCase().includes(trackingNumber.toLowerCase())
    );

    setTimeout(() => {
      setSearchResult(found || null);
      setSearching(false);
      
      if (!found) {
        alert('No shipment found with this tracking number');
      }
    }, 500);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'DELIVERED': return 'bg-green-100 text-green-800';
      case 'IN_TRANSIT': return 'bg-blue-100 text-blue-800';
      case 'DISPATCHED': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 border">
      <h3 className="text-lg font-semibold mb-4 flex items-center">
        <Search className="w-5 h-5 mr-2 text-blue-600" />
        Track Shipment
      </h3>
      
      {/* Search Input */}
      <div className="flex gap-3 mb-6">
        <input
          type="text"
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value)}
          placeholder="Enter tracking number (e.g., TRK000001)"
          className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button
          onClick={handleSearch}
          disabled={searching}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center space-x-2"
        >
          {searching ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <Search className="w-5 h-5" />
          )}
          <span>Track</span>
        </button>
      </div>

      {/* Search Result */}
      {searchResult && (
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold text-lg">{searchResult.tracking_number}</h4>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(searchResult.status)}`}>
              {searchResult.status}
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Package className="w-4 h-4 text-gray-600" />
                <span className="text-sm text-gray-600">Order:</span>
                <span className="font-medium">#{searchResult.order_id}</span>
              </div>
              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-gray-600" />
                <span className="text-sm text-gray-600">Supplier:</span>
                <span className="font-medium">{searchResult.supplier_name}</span>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-gray-600" />
                <span className="text-sm text-gray-600">Expected:</span>
                <span className="font-medium">
                  {new Date(searchResult.expected_delivery_date).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-gray-600" />
                <span className="text-sm text-gray-600">Priority:</span>
                <span className="font-medium capitalize">{searchResult.priority}</span>
              </div>
            </div>
          </div>

          {/* Status Timeline */}
          <div className="border-t pt-4">
            <h5 className="font-medium mb-3">Delivery Status</h5>
            <div className="flex items-center space-x-4">
              <div className={`flex items-center space-x-2 ${
                ['DISPATCHED', 'IN_TRANSIT', 'DELIVERED'].includes(searchResult.status) 
                  ? 'text-green-600' : 'text-gray-400'
              }`}>
                <div className={`w-3 h-3 rounded-full ${
                  ['DISPATCHED', 'IN_TRANSIT', 'DELIVERED'].includes(searchResult.status)
                    ? 'bg-green-500' : 'bg-gray-300'
                }`}></div>
                <span className="text-sm">Dispatched</span>
              </div>
              
              <div className={`flex items-center space-x-2 ${
                ['IN_TRANSIT', 'DELIVERED'].includes(searchResult.status)
                  ? 'text-green-600' : 'text-gray-400'
              }`}>
                <div className={`w-3 h-3 rounded-full ${
                  ['IN_TRANSIT', 'DELIVERED'].includes(searchResult.status)
                    ? 'bg-green-500' : 'bg-gray-300'
                }`}></div>
                <span className="text-sm">In Transit</span>
              </div>
              
              <div className={`flex items-center space-x-2 ${
                searchResult.status === 'DELIVERED' ? 'text-green-600' : 'text-gray-400'
              }`}>
                <div className={`w-3 h-3 rounded-full ${
                  searchResult.status === 'DELIVERED' ? 'bg-green-500' : 'bg-gray-300'
                }`}></div>
                <span className="text-sm">Delivered</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrackingSearch;