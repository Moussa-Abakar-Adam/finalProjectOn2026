import React, { useState, useEffect } from 'react';
import { Truck, MapPin, Clock, User, Package, AlertCircle, CheckCircle, Trash2, Settings, Calendar, Navigation, Activity, BarChart3, RefreshCw, TestTube } from 'lucide-react';
import { OrderDeliveryAPI } from '../../../api/api';
import { LogisticsAPI } from '../../../api/logisticsAPI';
import AddressDropdown from '../../common/AddressDropdown';
import SmartRouteInfo from '../../common/SmartRouteInfo';
import SmartRouteTest from '../../common/SmartRouteTest';
import AlternativeTracking from '../../common/AlternativeTracking';
import GPSTracking from '../../common/GPSTracking';

const LogisticsTab = () => {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [activeTab, setActiveTab] = useState('create');
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [trackingUpdates, setTrackingUpdates] = useState({});
  const [supplierDeliveries, setSupplierDeliveries] = useState([]);
  const [shipmentData, setShipmentData] = useState({
    orderId: '',
    warehouseLocation: 'Main Warehouse - Kigali',
    destinationAddress: '',
    plannedRoute: null,
    vehicleType: 'truck',
    assignedDriver: '',
    plannedDeparture: '',
    estimatedArrival: '',
    deliveryPriority: 'normal',
    trackingNumber: '',
    realTimeTracking: true,
    monitoringTriggers: {
      dispatch: true,
      geofencing: true,
      delays: true,
      delivery: true
    }
  });
  const [loading, setLoading] = useState(false);
  const [isRealTimeEnabled, setIsRealTimeEnabled] = useState(true);
  const [analytics, setAnalytics] = useState({
    totalShipments: 0,
    statusBreakdown: {},
    averageDeliveryTimeHours: 0,
    onTimeDeliveryRate: 0
  });
  const [delayedOrders, setDelayedOrders] = useState([]);

  const calculateEstimatedHours = (estimatedArrival) => {
    const now = new Date();
    const arrival = new Date(estimatedArrival);
    return Math.round((arrival - now) / (1000 * 60 * 60));
  };



  useEffect(() => {
    loadShipments();
    loadRetailerOrders();
    loadSupplierDeliveries();
    setLoading(false);
  }, []);
  
  // Real-time updates every 30 seconds
  useEffect(() => {
    if (!isRealTimeEnabled) return;
    
    const interval = setInterval(() => {
      loadShipments();
      loadSupplierDeliveries();
      loadRetailerOrders();
    }, 30000); // 30 seconds
    
    return () => clearInterval(interval);
  }, [isRealTimeEnabled]);
  
  const loadShipments = async () => {
    try {
      const shipmentsData = await LogisticsAPI.getShipments();
      setShipments(shipmentsData.results || shipmentsData);
    } catch (error) {
      console.error('Error loading shipments:', error);
    }
  };
  
  const loadRetailerOrders = async () => {
    try {
      const { RetailerAPI } = await import('../../../api/retailerAPI');
      const ordersData = await RetailerAPI.getOrders();
      const pendingOrders = ordersData.filter(order => order.status === 'PENDING');
      setOrders(pendingOrders);
    } catch (error) {
      console.error('Error loading retailer orders:', error);
    }
  };
  
  const loadSupplierDeliveries = async () => {
    try {
      const deliveries = await LogisticsAPI.getSupplierDeliveries();
      setSupplierDeliveries(deliveries.results || deliveries);
    } catch (error) {
      console.error('Error loading supplier deliveries:', error);
    }
  };

  useEffect(() => {
    // No loading needed for fresh start
  }, [activeTab]);



  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        console.log('Loading analytics data...');
        const logisticsData = await LogisticsAPI.getLogisticsAnalytics();
        console.log('Analytics data received:', logisticsData);
        
        setAnalytics({
          totalShipments: logisticsData.totalShipments || 0,
          statusBreakdown: logisticsData.statusBreakdown || {},
          averageDeliveryTimeHours: logisticsData.averageDeliveryTimeHours || 0,
          onTimeDeliveryRate: logisticsData.onTimeDeliveryRate || 0,
          delayedShipments: logisticsData.delayedShipments || 0,
          completedDeliveries: logisticsData.completedDeliveries || 0,
          onTimeDeliveries: logisticsData.onTimeDeliveries || 0,
          topRoutes: logisticsData.topRoutes || [],
          vehicleUtilization: logisticsData.vehicleUtilization || []
        });
      } catch (error) {
        console.error('Error loading analytics:', error);
      }
    };
    if (activeTab === 'analytics') {
      loadAnalytics();
    }
  }, [activeTab]);

  useEffect(() => {
    if (selectedShipment) {
      // loadTrackingUpdates(selectedShipment.id);
    }
  }, [selectedShipment]);

  // Fresh start - no pre-loaded data



  const handleOrderSelect = async (order) => {
    setSelectedOrder(order);
    
    try {
      const destination = extractDestinationFromAddress(order.shipping_address);
      const etaResult = await LogisticsAPI.predictETA('Kigali', destination, 'truck', 'normal');
      
      const departureTime = new Date();
      departureTime.setHours(departureTime.getHours() + 2);
      
      const arrivalTime = new Date(departureTime);
      arrivalTime.setHours(arrivalTime.getHours() + etaResult.estimated_hours);
      
      setShipmentData({
        ...shipmentData,
        orderId: order.id,
        destinationAddress: order.shipping_address || '',
        trackingNumber: `TRK${Date.now().toString().slice(-6)}`,
        plannedDeparture: departureTime.toISOString().slice(0, 16),
        estimatedArrival: arrivalTime.toISOString().slice(0, 16)
      });
    } catch (error) {
      console.error('Error getting ETA:', error);
      const destination = extractDestinationFromAddress(order.shipping_address);
      const etaResult = calculateLocalETA('Kigali', destination, 'truck', 'normal');
      
      const departureTime = new Date();
      departureTime.setHours(departureTime.getHours() + 2);
      const arrivalTime = new Date(departureTime);
      arrivalTime.setHours(arrivalTime.getHours() + etaResult.estimated_hours);
      
      setShipmentData({
        ...shipmentData,
        orderId: order.id,
        destinationAddress: order.shipping_address || '',
        trackingNumber: `TRK${Date.now().toString().slice(-6)}`,
        plannedDeparture: departureTime.toISOString().slice(0, 16),
        estimatedArrival: arrivalTime.toISOString().slice(0, 16)
      });
    }
  };
  
  const calculateLocalETA = (origin, destination, vehicleType, priority) => {
    const distanceMap = {
      'Kampala': 380, 'Nairobi': 1100, 'Dar es Salaam': 1200,
      'Musanze': 62, 'Huye': 137, 'Rubavu': 160, 'Bujumbura': 340
    };
    
    const distance = distanceMap[destination] || 500;
    const baseSpeed = 45;
    const vehicleFactors = { 'truck': 1.0, 'van': 1.15, 'cold-truck': 0.9 };
    const priorityFactors = { 'normal': 1.0, 'urgent': 0.8, 'high-value': 1.1 };
    
    const speedFactor = vehicleFactors[vehicleType] || 1.0;
    const priorityFactor = priorityFactors[priority] || 1.0;
    
    const estimatedHours = (distance / baseSpeed) * (1 / speedFactor) * priorityFactor;
    
    return {
      estimated_hours: Math.round(estimatedHours * 10) / 10,
      estimated_cost: Math.round(distance * 0.6),
      distance_km: distance,
      confidence: 75
    };
  };

  const extractDestinationFromAddress = (address) => {
    if (!address) return 'Kampala';
    const cities = ['Kampala', 'Nairobi', 'Dar es Salaam', 'Bujumbura', 'Musanze', 'Huye', 'Rubavu'];
    const foundCity = cities.find(city => address.toLowerCase().includes(city.toLowerCase()));
    return foundCity || 'Kampala';
  };

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setShipmentData({
        ...shipmentData,
        [parent]: {
          ...shipmentData[parent],
          [child]: value
        }
      });
    } else {
      setShipmentData({
        ...shipmentData,
        [field]: value
      });
    }
  };

  const handleCreateShipment = async () => {
    try {
      // Calculate delivery date from order's AI estimation
      const deliveryDate = new Date();
      deliveryDate.setHours(deliveryDate.getHours() + (selectedOrder.ai_estimated_delivery_hours || 48));
      
      // Create supplier delivery with DISPATCHED status using order data
      const deliveryData = {
        order_id: selectedOrder.id,
        supplier_name: 'Vinic AI Winery',
        expected_delivery_date: deliveryDate.toISOString(),
        priority: 'normal',
        temperature_controlled: selectedOrder.vehicle_type === 'Cold Truck',
        tracking_number: `TRK${selectedOrder.id.toString().padStart(6, '0')}`,
        status: 'DISPATCHED'
      };
      
      const delivery = await LogisticsAPI.createSupplierDelivery(deliveryData);
      
      // Update order status to PROCESSING
      try {
        const { RetailerAPI } = await import('../../../api/retailerAPI');
        await RetailerAPI.updateOrderStatus(selectedOrder.id, 'PROCESSING');
        
        // Also update local state immediately to prevent duplicate shipments
        setOrders(prevOrders => prevOrders.filter(order => order.id !== selectedOrder.id));
      } catch (error) {
        console.error('Failed to update order status:', error);
        // Still remove from local state to prevent duplicate shipments
        setOrders(prevOrders => prevOrders.filter(order => order.id !== selectedOrder.id));
      }
      
      alert(`Order dispatched! Tracking: ${delivery.tracking_number}`);
      
      setSelectedOrder(null);
      loadSupplierDeliveries();
      setActiveTab('track');
    } catch (error) {
      console.error('Error creating shipment:', error);
      alert('Failed to create shipment: ' + error.message);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'DELIVERED': return 'bg-green-100 text-green-800';
      case 'SHIPPED': return 'bg-blue-100 text-blue-800';
      case 'PROCESSING': return 'bg-yellow-100 text-yellow-800';
      case 'PENDING': return 'bg-gray-100 text-gray-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const deleteDelivery = async (delivery) => {
    if (window.confirm(`Are you sure you want to delete delivery ${delivery.tracking_number}?`)) {
      try {
        await LogisticsAPI.deleteSupplierDelivery(delivery.id);
        alert('Delivery deleted successfully! 🗑️');
        // Fresh start - no loading needed
      } catch (error) {
        console.error('Error deleting delivery:', error);
        alert('Failed to delete delivery: ' + error.message);
      }
    }
  };

  const markAsInTransit = async (delivery) => {
    try {
      await LogisticsAPI.updateSupplierDeliveryStatus(delivery.id, 'IN_TRANSIT');
      
      // Update order status to SHIPPED
      try {
        const { RetailerAPI } = await import('../../../api/retailerAPI');
        await RetailerAPI.updateOrderStatus(delivery.order_id, 'SHIPPED');
      } catch (error) {
        console.log('Could not update order status:', error);
      }
      
      alert('Order marked as In Transit! 🚛');
      loadSupplierDeliveries();
    } catch (error) {
      console.error('Error marking as in transit:', error);
      alert('Failed to update status: ' + error.message);
    }
  };
  
  const markAsDelivered = async (delivery) => {
    try {
      await LogisticsAPI.updateSupplierDeliveryStatus(delivery.id, 'DELIVERED');
      
      // Update order status to DELIVERED
      try {
        const { RetailerAPI } = await import('../../../api/retailerAPI');
        await RetailerAPI.updateOrderStatus(delivery.order_id, 'DELIVERED');
      } catch (error) {
        console.log('Could not update order status:', error);
      }
      
      alert('Order marked as Delivered! 📦');
      loadSupplierDeliveries();
    } catch (error) {
      console.error('Error marking as delivered:', error);
      alert('Failed to update status: ' + error.message);
    }
  };

  const markAsWellDone = async (delivery) => {
    try {
      const completionTime = new Date().toISOString();
      await LogisticsAPI.updateSupplierDeliveryStatus(delivery.id, 'WELL_DONE', null, `Completed at ${completionTime}`, null, null, {
        completion_time: completionTime
      });
      
      if (delivery.ai_estimated_hours && delivery.shipment_created_at) {
        const created = new Date(delivery.shipment_created_at);
        const completed = new Date(completionTime);
        const actualHours = (completed - created) / (1000 * 60 * 60);
        const difference = actualHours - delivery.ai_estimated_hours;
        
        if (Math.abs(difference) < 0.1) {
          alert('Order completed exactly on time! 🎯✅');
        } else if (difference < 0) {
          alert(`Order completed ${Math.abs(difference).toFixed(1)} hours EARLY! 🎉✅`);
        } else {
          alert(`Order completed ${difference.toFixed(1)} hours late. ✅`);
        }
      } else {
        alert('Order marked as Well Done! ✅');
      }
      
      // Fresh start - no loading needed
    } catch (error) {
      console.error('Error marking as well done:', error);
      alert('Failed to update status: ' + error.message);
    }
  };

  function renderSupplierDeliveries() {
    const activeDeliveries = supplierDeliveries.filter(d => !['DELIVERED', 'WELL_DONE'].includes(d.status));
    const completedDeliveries = supplierDeliveries.filter(d => ['DELIVERED', 'WELL_DONE'].includes(d.status));
    
    if (supplierDeliveries.length === 0) {
      return (
        <div className="text-center py-12">
          <Package className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Deliveries Yet</h3>
          <p className="text-gray-500">Create orders to start tracking deliveries</p>
        </div>
      );
    }
    
    return (
      <div className="space-y-6">
        {/* Active Deliveries */}
        {activeDeliveries.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Active Deliveries ({activeDeliveries.length})</h3>
            <div className="space-y-4">
              {activeDeliveries.map(delivery => (
                <div key={delivery.id} className="p-4 border rounded-lg bg-white">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-gray-900">{delivery.tracking_number}</h4>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      delivery.status === 'IN_TRANSIT' ? 'bg-blue-100 text-blue-800' :
                      delivery.status === 'DISPATCHED' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {delivery.status}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 mb-3">
                    <p><strong>Supplier:</strong> {delivery.supplier_name}</p>
                    <p><strong>Order:</strong> #{delivery.order_id || 'N/A'}</p>
                    <p><strong>Expected:</strong> {new Date(delivery.expected_delivery_date).toLocaleString()}</p>
                    <p><strong>Priority:</strong> {delivery.priority}</p>
                    {delivery.temperature_controlled && (
                      <p className="text-blue-600"><strong>Temperature Controlled</strong></p>
                    )}
                  </div>
                  
                  {/* Real-Time Progress Tracking */}
                  {(() => {
                    const timeProgress = calculateTimeProgress({
                      estimated_arrival: delivery.expected_delivery_date,
                      created_at: delivery.created_at || new Date().toISOString(),
                      status: delivery.status
                    });
                    
                    return (
                      <div className="mb-3">
                        <div className="flex justify-between text-xs mb-1">
                          <span>Time Progress</span>
                          <span className={`font-medium ${
                            timeProgress?.isDelayed ? 'text-red-600' : 'text-blue-600'
                          }`}>
                            {timeProgress ? `${timeProgress.progress}%` : '0%'}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all duration-500 ${
                              timeProgress?.isDelayed ? 'bg-red-500' : 'bg-blue-500'
                            }`}
                            style={{ 
                              width: `${timeProgress ? Math.min(100, timeProgress.progress) : 0}%`
                            }}
                          ></div>
                        </div>
                        <div className="flex justify-between text-xs mt-1">
                          <span className="text-gray-500">Created</span>
                          <span className={timeProgress?.isDelayed ? 'text-red-600 font-medium' : 'text-gray-500'}>
                            {timeProgress ? (
                              timeProgress.isDelayed ? 
                                `${timeProgress.delayHours}h overdue` : 
                                `${timeProgress.remainingHours}h remaining`
                            ) : 'Expected delivery'}
                          </span>
                        </div>
                        {timeProgress?.isDelayed && (
                          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                            ⚠️ Delivery is {timeProgress.delayHours} hours overdue
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  
                  <div className="flex items-center space-x-2">
                    {delivery.status === 'DISPATCHED' && (
                      <button 
                        onClick={() => markAsInTransit(delivery)}
                        className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium hover:bg-blue-200"
                      >
                        🚛 In Transit
                      </button>
                    )}
                    
                    {delivery.status === 'IN_TRANSIT' && (
                      <button 
                        onClick={() => markAsDelivered(delivery)}
                        className="px-3 py-1 bg-green-100 text-green-700 rounded text-xs font-medium hover:bg-green-200"
                      >
                        📦 Delivered
                      </button>
                    )}
                    
                    <button 
                      onClick={() => deleteDelivery(delivery)}
                      className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs hover:bg-red-200"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Completed Deliveries */}
        {completedDeliveries.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Completed Deliveries ({completedDeliveries.length})</h3>
            <div className="space-y-4">
              {completedDeliveries.map(delivery => (
                <div key={delivery.id} className="p-4 border rounded-lg bg-gray-50">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-gray-900">{delivery.tracking_number}</h4>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      delivery.status === 'WELL_DONE' ? 'bg-purple-100 text-purple-800' :
                      delivery.status === 'DELIVERED' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {delivery.status}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 mb-3">
                    <p><strong>Supplier:</strong> {delivery.supplier_name}</p>
                    <p><strong>Order:</strong> #{delivery.order_id}</p>
                    <p><strong>Completed:</strong> {new Date(delivery.expected_delivery_date).toLocaleString()}</p>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {delivery.status === 'DELIVERED' && (
                      <button 
                        onClick={() => markAsWellDone(delivery)}
                        className="px-3 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium hover:bg-purple-200"
                      >
                        ✅ Well Done
                      </button>
                    )}
                    
                    <button 
                      onClick={() => deleteDelivery(delivery)}
                      className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs hover:bg-red-200"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* No deliveries message */}
        {activeDeliveries.length === 0 && completedDeliveries.length === 0 && (
          <div className="text-center py-12">
            <Package className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Deliveries</h3>
            <p className="text-gray-500">Create orders to start tracking deliveries</p>
          </div>
        )}
      </div>
    );
  }

  function renderCreateShipment() {
    if (orders.length === 0) {
      return (
        <div className="text-center py-12">
          <Package className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Orders Available</h3>
          <p className="text-gray-500">Create orders first to start shipment process</p>
        </div>
      );
    }
    
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order Selection */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Ready to Ship ({orders.length})</h3>
          {orders.map(order => (
            <div 
              key={order.id} 
              onClick={() => handleOrderSelect(order)}
              className={`p-4 border rounded-lg cursor-pointer transition-all ${
                selectedOrder?.id === order.id 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-medium text-gray-900">Order #{order.id}</h4>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                  {order.status}
                </span>
              </div>
              <div className="text-sm text-gray-600">
                <p><strong>Customer:</strong> {order.customer_name}</p>
                <p><strong>Product:</strong> {order.product_name}</p>
                <p><strong>Quantity:</strong> {order.quantity} bottles</p>
                <p><strong>Destination:</strong> {order.shipping_address}</p>
                <p><strong>Vehicle:</strong> {order.vehicle_type}</p>
              </div>
            </div>
          ))}
        </div>
        
        {/* Shipment Form */}
        <div className="space-y-4">
          {selectedOrder ? (
            <div className="bg-gray-50 p-6 rounded-xl">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Create Shipment</h3>
              
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3">Order Details</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div><strong>Customer:</strong> {selectedOrder.customer_name}</div>
                    <div><strong>Product:</strong> {selectedOrder.product_name}</div>
                    <div><strong>Quantity:</strong> {selectedOrder.quantity} bottles</div>
                    <div><strong>Destination:</strong> {selectedOrder.shipping_address}</div>
                  </div>
                </div>
                
                <div className="bg-green-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3">AI Route Analysis</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div><strong>Vehicle:</strong> {selectedOrder.vehicle_type}</div>
                    <div><strong>Delivery Time:</strong> {selectedOrder.ai_estimated_delivery_hours}h</div>
                    <div><strong>Delivery Cost:</strong> ${selectedOrder.estimated_delivery_cost}</div>
                    <div><strong>Tracking:</strong> TRK{selectedOrder.id.toString().padStart(6, '0')}</div>
                  </div>
                </div>
                
                <button
                  onClick={handleCreateShipment}
                  className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  🚛 Dispatch Order
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <Package className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>Select an order to create shipment</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const calculateTimeProgress = (shipment) => {
    if (!shipment.estimated_arrival || shipment.status === 'DELIVERED') return null;
    
    const now = new Date();
    const created = new Date(shipment.created_at);
    const estimated = new Date(shipment.estimated_arrival);
    
    const totalTime = estimated - created;
    const elapsed = now - created;
    const progress = Math.min(100, Math.max(0, (elapsed / totalTime) * 100));
    
    const remainingHours = Math.max(0, (estimated - now) / (1000 * 60 * 60));
    const isDelayed = now > estimated;
    
    return {
      progress: Math.round(progress),
      remainingHours: Math.round(remainingHours * 10) / 10,
      isDelayed,
      delayHours: isDelayed ? Math.round(((now - estimated) / (1000 * 60 * 60)) * 10) / 10 : 0
    };
  };

  function renderTrackShipments() {
    return renderSupplierDeliveries();
  }

  function renderAnalytics() {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-blue-50 p-6 rounded-xl">
            <div className="flex items-center">
              <Package className="w-8 h-8 text-blue-600" />
              <div className="ml-3">
                <p className="text-sm text-blue-600">Total Shipments</p>
                <p className="text-2xl font-bold text-blue-900">{analytics.totalShipments || 0}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-green-50 p-6 rounded-xl">
            <div className="flex items-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
              <div className="ml-3">
                <p className="text-sm text-green-600">Delivered</p>
                <p className="text-2xl font-bold text-green-900">{(analytics.statusBreakdown?.DELIVERED || 0) + (analytics.statusBreakdown?.WELL_DONE || 0)}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-yellow-50 p-6 rounded-xl">
            <div className="flex items-center">
              <Clock className="w-8 h-8 text-yellow-600" />
              <div className="ml-3">
                <p className="text-sm text-yellow-600">Avg Delivery Time</p>
                <p className="text-2xl font-bold text-yellow-900">{analytics.averageDeliveryTimeHours || 0}h</p>
              </div>
            </div>
          </div>
          
          <div className="bg-purple-50 p-6 rounded-xl">
            <div className="flex items-center">
              <BarChart3 className="w-8 h-8 text-purple-600" />
              <div className="ml-3">
                <p className="text-sm text-purple-600">On-Time Rate</p>
                <p className="text-2xl font-bold text-purple-900">{analytics.onTimeDeliveryRate || 0}%</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <AlertCircle className="w-5 h-5 mr-2 text-red-600" />
              Delivery Performance
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Delayed Shipments:</span>
                <span className="font-bold text-red-600">{analytics.delayedShipments || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Completed Deliveries:</span>
                <span className="font-bold text-green-600">{analytics.completedDeliveries || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">On-Time Deliveries:</span>
                <span className="font-bold text-blue-600">{analytics.onTimeDeliveries || 0}</span>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <Truck className="w-5 h-5 mr-2 text-blue-600" />
              Vehicle Utilization
            </h3>
            <div className="space-y-3">
              {(analytics.vehicleUtilization || []).map((vehicle, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-gray-600 capitalize">
                    {vehicle.vehicle_type === 'Cold Truck' ? '❄️ Cold Truck' : 
                     vehicle.vehicle_type === 'Large Truck' ? '🚛 Large Truck' :
                     vehicle.vehicle_type === 'Medium Truck' ? '🚚 Medium Truck' : '🚐 Small Van'}
                  </span>
                  <span className="font-bold text-blue-600">{vehicle.count} orders</span>
                </div>
              ))}
              {(!analytics.vehicleUtilization || analytics.vehicleUtilization.length === 0) && (
                <p className="text-gray-500 text-center py-4">No vehicle data available</p>
              )}
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <Navigation className="w-5 h-5 mr-2 text-green-600" />
            Top Routes
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Destination</th>
                  <th className="text-left py-2">Shipments</th>
                  <th className="text-left py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {(analytics.topRoutes || []).map((route, index) => (
                  <tr key={index} className="border-b">
                    <td className="py-2 text-gray-900">
                      {route.shipping_address ? route.shipping_address.split(',')[1] || route.shipping_address.split(',')[0] : 'Unknown'}
                    </td>
                    <td className="py-2 font-semibold text-blue-600">{route.count}</td>
                    <td className="py-2">
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                        Active Route
                      </span>
                    </td>
                  </tr>
                ))}
                {(!analytics.topRoutes || analytics.topRoutes.length === 0) && (
                  <tr>
                    <td colSpan="3" className="text-center py-8 text-gray-500">
                      No route data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Logistics Management</h2>
          <p className="text-gray-600 mt-1">AI-powered route optimization and real-time shipment tracking</p>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setIsRealTimeEnabled(!isRealTimeEnabled)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              isRealTimeEnabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${
              isRealTimeEnabled ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
            }`}></div>
            <span>{isRealTimeEnabled ? 'Live Tracking' : 'Paused'}</span>
          </button>
          <button
            onClick={() => {
              loadShipments();
              loadSupplierDeliveries();
              loadRetailerOrders();
            }}
            className="px-4 py-2 bg-blue-100 text-blue-800 rounded-lg hover:bg-blue-200 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'create', label: 'Create Shipment', icon: Package },
              { id: 'track', label: 'Track Shipments', icon: Activity },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'test', label: 'Smart Routes Test', icon: TestTube },
              { id: 'gps', label: 'GPS Tracking', icon: Navigation }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center space-x-2 py-4 border-b-2 font-medium text-sm ${
                  activeTab === id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'create' && renderCreateShipment()}
          {activeTab === 'track' && renderTrackShipments()}
          {activeTab === 'analytics' && renderAnalytics()}
          {activeTab === 'test' && <SmartRouteTest />}
          {activeTab === 'gps' && <GPSTracking shipments={supplierDeliveries} />}
        </div>
      </div>
    </div>
  );
};

export default LogisticsTab;