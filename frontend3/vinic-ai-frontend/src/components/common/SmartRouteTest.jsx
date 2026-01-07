import React, { useState } from 'react';
import { TestTube, CheckCircle, AlertTriangle, MapPin, Clock, DollarSign } from 'lucide-react';
import { LogisticsAPI } from '../../api/logisticsAPI';
import AddressDropdown from './AddressDropdown';

const SmartRouteTest = () => {
  const [testResults, setTestResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDestination, setSelectedDestination] = useState('');

  const [realOrders, setRealOrders] = useState([]);
  
  // Load real orders for testing
  React.useEffect(() => {
    const loadRealOrders = async () => {
      try {
        const { RetailerAPI } = await import('../../api/retailerAPI');
        const orders = await RetailerAPI.getOrders();
        setRealOrders(orders.slice(0, 5)); // Use first 5 orders
      } catch (error) {
        console.error('Could not load real orders:', error);
      }
    };
    loadRealOrders();
  }, []);
  
  const mapVehicleType = (vehicleType) => {
    const mapping = {
      'Small Van': 'van',
      'Medium Truck': 'truck', 
      'Large Truck': 'truck',
      'Cold Truck': 'cold-truck'
    };
    return mapping[vehicleType] || 'truck';
  };
  
  const testRoutes = realOrders.length > 0 ? realOrders.map(order => ({
    destination: order.shipping_address?.split(',')[1]?.trim() || order.shipping_address?.split(',')[0]?.trim() || 'Kampala',
    vehicleType: mapVehicleType(order.vehicle_type),
    priority: 'normal',
    orderId: order.id,
    customerName: order.customer_name
  })) : [
    { destination: 'Kampala', vehicleType: 'truck', priority: 'normal' },
    { destination: 'Nairobi', vehicleType: 'van', priority: 'urgent' },
    { destination: 'Dar es Salaam', vehicleType: 'cold-truck', priority: 'high-value' },
    { destination: 'Bujumbura', vehicleType: 'truck', priority: 'normal' },
    { destination: 'Musanze', vehicleType: 'van', priority: 'normal' }
  ];

  const runSmartRouteTests = async () => {
    setLoading(true);
    setTestResults([]);
    
    const results = [];
    
    for (const test of testRoutes) {
      try {
        const startTime = Date.now();
        const routeData = await LogisticsAPI.predictETA('Kigali', test.destination, test.vehicleType, test.priority);
        const responseTime = Date.now() - startTime;
        
        results.push({
          ...test,
          success: true,
          data: routeData,
          responseTime,
          isRealData: routeData.confidence >= 85 && routeData.destination_country !== 'Unknown'
        });
      } catch (error) {
        results.push({
          ...test,
          success: false,
          error: error.message,
          responseTime: 0,
          isRealData: false
        });
      }
    }
    
    setTestResults(results);
    setLoading(false);
  };

  const testSingleRoute = async () => {
    if (!selectedDestination) {
      alert('Please select a destination first');
      return;
    }
    
    setLoading(true);
    try {
      const startTime = Date.now();
      const routeData = await LogisticsAPI.predictETA('Kigali', selectedDestination, 'truck', 'normal');
      const responseTime = Date.now() - startTime;
      
      const result = {
        destination: selectedDestination,
        vehicleType: 'truck',
        priority: 'normal',
        success: true,
        data: routeData,
        responseTime,
        isRealData: routeData.confidence >= 85 && routeData.destination_country !== 'Unknown'
      };
      
      setTestResults([result]);
    } catch (error) {
      setTestResults([{
        destination: selectedDestination,
        vehicleType: 'truck',
        priority: 'normal',
        success: false,
        error: error.message,
        responseTime: 0,
        isRealData: false
      }]);
    }
    setLoading(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
          <TestTube className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900">🤖 Smart Routes Test Center</h2>
          <p className="text-gray-600 text-sm">Verify AI route optimization and data sources</p>
        </div>
      </div>

      {/* Test Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-900">Batch Test (Predefined Routes)</h3>
          <button
            onClick={runSmartRouteTests}
            disabled={loading}
            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 font-medium transition-all duration-200"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <TestTube className="w-5 h-5" />
            )}
            <span>{loading ? 'Testing Routes...' : 'Run All Tests'}</span>
          </button>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-gray-900">Single Route Test</h3>
          <AddressDropdown
            value={selectedDestination}
            onChange={setSelectedDestination}
            placeholder="Select test destination..."
            className="w-full"
            showCountryFlags={true}
          />
          <button
            onClick={testSingleRoute}
            disabled={loading || !selectedDestination}
            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-lg hover:from-green-700 hover:to-teal-700 disabled:opacity-50 font-medium transition-all duration-200"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <MapPin className="w-5 h-5" />
            )}
            <span>{loading ? 'Testing Route...' : 'Test Selected Route'}</span>
          </button>
        </div>
      </div>

      {/* Test Results */}
      {testResults.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-900 flex items-center space-x-2">
            <span>Test Results</span>
            <span className="text-sm text-gray-500">({testResults.length} routes tested)</span>
          </h3>
          
          <div className="grid grid-cols-1 gap-4">
            {testResults.map((result, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border-2 ${
                  result.success 
                    ? result.isRealData 
                      ? 'border-green-200 bg-green-50' 
                      : 'border-yellow-200 bg-yellow-50'
                    : 'border-red-200 bg-red-50'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    {result.success ? (
                      result.isRealData ? (
                        <CheckCircle className="w-6 h-6 text-green-600" />
                      ) : (
                        <AlertTriangle className="w-6 h-6 text-yellow-600" />
                      )
                    ) : (
                      <AlertTriangle className="w-6 h-6 text-red-600" />
                    )}
                    <div>
                      <h4 className="font-semibold text-gray-900">{result.destination}</h4>
                      <p className="text-sm text-gray-600">
                        {result.vehicleType} • {result.priority} priority
                        {result.orderId && ` • Order #${result.orderId}`}
                        {result.customerName && ` • ${result.customerName}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                      result.success 
                        ? result.isRealData 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {result.success 
                        ? result.isRealData 
                          ? '✅ Verified' 
                          : '⚠️ Fallback Data'
                        : '❌ Failed'
                      }
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{result.responseTime}ms</p>
                  </div>
                </div>

                {result.success && result.data && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                    <div className="bg-white p-3 rounded-lg">
                      <div className="flex items-center space-x-2 mb-1">
                        <Clock className="w-4 h-4 text-blue-600" />
                        <span className="text-xs text-gray-600">Time</span>
                      </div>
                      <div className="font-bold text-gray-900">{result.data.estimated_hours}h</div>
                    </div>
                    <div className="bg-white p-3 rounded-lg">
                      <div className="flex items-center space-x-2 mb-1">
                        <DollarSign className="w-4 h-4 text-green-600" />
                        <span className="text-xs text-gray-600">Cost</span>
                      </div>
                      <div className="font-bold text-gray-900">${result.data.estimated_cost}</div>
                    </div>
                    <div className="bg-white p-3 rounded-lg">
                      <div className="flex items-center space-x-2 mb-1">
                        <MapPin className="w-4 h-4 text-purple-600" />
                        <span className="text-xs text-gray-600">Distance</span>
                      </div>
                      <div className="font-bold text-gray-900">{result.data.distance_km}km</div>
                    </div>
                    <div className="bg-white p-3 rounded-lg">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-purple-600">🎯</span>
                        <span className="text-xs text-gray-600">Confidence</span>
                      </div>
                      <div className="font-bold text-gray-900">{result.data.confidence}%</div>
                    </div>
                  </div>
                )}

                {result.success && result.data && result.data.destination_country && (
                  <div className="mt-3 p-3 bg-white rounded-lg">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Country:</span>
                        <div className="font-medium">{result.data.destination_country}</div>
                      </div>
                      {result.data.cross_border_delay > 0 && (
                        <div>
                          <span className="text-gray-600">Border Delay:</span>
                          <div className="font-medium text-orange-600">{result.data.cross_border_delay}h</div>
                        </div>
                      )}
                      {result.data.customs_cost > 0 && (
                        <div>
                          <span className="text-gray-600">Customs:</span>
                          <div className="font-medium text-red-600">${result.data.customs_cost}</div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {!result.success && (
                  <div className="mt-3 p-3 bg-red-100 rounded-lg">
                    <p className="text-red-800 text-sm font-medium">Error: {result.error}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-semibold text-gray-900 mb-2">Test Summary</h4>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {testResults.filter(r => r.success && r.isRealData).length}
                </div>
                <div className="text-gray-600">Real Data</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">
                  {testResults.filter(r => r.success && !r.isRealData).length}
                </div>
                <div className="text-gray-600">Fallback Data</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">
                  {testResults.filter(r => !r.success).length}
                </div>
                <div className="text-gray-600">Failed</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartRouteTest;