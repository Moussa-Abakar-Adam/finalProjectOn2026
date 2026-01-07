import React, { useState, useEffect } from 'react';
import { Grape, Thermometer, Package, Truck, TrendingUp, AlertTriangle, CheckCircle, Clock, Download, ShoppingCart } from 'lucide-react';
import MarketTrendsReports from './MarketTrendsReports';
import { 
  fetchGlobalDashboard, 
  fetchHarvestSchedules, 
  fetchFermentationStatus, 
  fetchInventoryLevels, 
  fetchSupplyChainStatus, 
  fetchSalesForecasts,
  fetchSystemAlerts,
  exportReport
} from '../../../api/adminOperations';

const GlobalOperationsDashboard = () => {
  const [dashboardData, setDashboardData] = useState({});
  const [harvestSchedules, setHarvestSchedules] = useState([]);
  const [fermentationStatus, setFermentationStatus] = useState([]);
  const [inventoryLevels, setInventoryLevels] = useState({});
  const [supplyChain, setSupplyChain] = useState([]);
  const [salesForecasts, setSalesForecasts] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeView, setActiveView] = useState('overview');

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [
        dashboard,
        harvest,
        fermentation,
        inventory,
        supply,
        sales,
        systemAlerts,
        ordersData
      ] = await Promise.all([
        fetchGlobalDashboard(),
        fetchHarvestSchedules(),
        fetchFermentationStatus(),
        fetchInventoryLevels(),
        fetchSupplyChainStatus(),
        fetchSalesForecasts(),
        fetchSystemAlerts(),
fetch('http://localhost:8000/api/inventory/orders/', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }).then(res => {
          if (res.ok) {
            return res.json();
          }
          throw new Error('Failed to fetch orders');
        }).catch(() => ({ results: [] }))
      ]);

      console.log('Harvest recommendations received:', harvest);
      setDashboardData(dashboard);
      setHarvestSchedules(harvest.results || harvest);
      setFermentationStatus(fermentation.results || fermentation);
      setInventoryLevels(inventory);
      setSupplyChain(supply.results || supply);
      setSalesForecasts(sales);
      setAlerts(systemAlerts.results || systemAlerts);
      setOrders(Array.isArray(ordersData.results) ? ordersData.results : Array.isArray(ordersData) ? ordersData : []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const [showExportModal, setShowExportModal] = useState(false);

  const handleExportReport = async (reportType) => {
    try {
      const { 
        generateHarvestReport, 
        generateOrderReport, 
        generateOverviewReport,
        generateFermentationReport,
        generateInventoryReport,
        generateSupplyChainReport
      } = await import('../../../utils/pdfReports');
      
      switch (reportType) {
        case 'overview':
          await generateOverviewReport(dashboardData, harvestSchedules, fermentationStatus, orders, alerts);
          break;
        case 'harvest':
          await generateHarvestReport(harvestSchedules, [], null, 'all');
          break;
        case 'fermentation':
          await generateFermentationReport(fermentationStatus);
          break;
        case 'inventory':
          await generateInventoryReport(inventoryLevels);
          break;
        case 'orders':
          await generateOrderReport(orders, null, 'all', 'summary');
          break;
        case 'supply':
          await generateSupplyChainReport(supplyChain);
          break;
        default:
          alert('Report type not supported');
      }
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Failed to export report');
    }
  };

  const getAlertColor = (severity) => {
    const colors = {
      'critical': 'bg-red-100 text-red-800 border-red-200',
      'high': 'bg-orange-100 text-orange-800 border-orange-200',
      'medium': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'low': 'bg-blue-100 text-blue-800 border-blue-200'
    };
    return colors[severity] || colors.low;
  };

  return (
    <div className="p-6 font-bold text-lg" style={{ fontFamily: 'Times New Roman, serif' }}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-4xl font-bold text-gray-900">Global Operations Dashboard</h2>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowExportModal(true)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex space-x-8">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'harvest', label: 'AI Harvest Recommendations' },
            { id: 'fermentation', label: 'Fermentation' },
            { id: 'inventory', label: 'Inventory' },
            { id: 'orders', label: 'Orders Management' },
            { id: 'sales', label: 'Market Trends & Reports' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              className={`py-3 px-2 border-b-2 font-bold text-lg ${
                activeView === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeView === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl shadow-lg p-8 border border-purple-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center">
                <Grape className="w-12 h-12 text-purple-600" />
                <div className="ml-6">
                  <p className="text-lg font-bold text-purple-700">Active Vineyards</p>
                  <p className="text-4xl font-bold text-purple-900">{dashboardData.active_vineyards || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl shadow-lg p-8 border border-red-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center">
                <Thermometer className="w-12 h-12 text-red-600" />
                <div className="ml-6">
                  <p className="text-lg font-bold text-red-700">Fermentation Tanks</p>
                  <p className="text-4xl font-bold text-red-900">{fermentationStatus.length || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl shadow-lg p-8 border border-blue-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center">
                <Package className="w-12 h-12 text-blue-600" />
                <div className="ml-6">
                  <p className="text-lg font-bold text-blue-700">Total Orders</p>
                  <p className="text-4xl font-bold text-blue-900">{Array.isArray(orders) ? orders.length : 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl shadow-lg p-8 border border-green-200 hover:shadow-xl transition-shadow">
              <div className="flex items-center">
                <TrendingUp className="w-12 h-12 text-green-600" />
                <div className="ml-6">
                  <p className="text-lg font-bold text-green-700">Total Harvests</p>
                  <p className="text-4xl font-bold text-green-900">{harvestSchedules.length || 0}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Alerts Section */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200">
            <div className="p-8 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-gray-900">System Alerts</h3>
                <span className="text-lg font-bold text-gray-600">{alerts.length} alerts</span>
              </div>
            </div>
            <div className="p-8">
              {alerts.length > 0 ? (
                <div className="space-y-6">
                  {alerts.map((alert) => (
                    <div key={alert.id} className={`p-6 rounded-xl border-2 ${getAlertColor(alert.severity)}`}>
                      <div className="flex items-start">
                        <AlertTriangle className="w-6 h-6 mt-0.5 mr-4" />
                        <div className="flex-1">
                          <h4 className="text-lg font-bold">{alert.title}</h4>
                          <p className="text-base mt-2">{alert.message}</p>
                          <p className="text-sm mt-3 opacity-75">
                            {new Date(alert.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-6" />
                  <h3 className="text-2xl font-bold text-gray-900 mb-4">All Systems Normal</h3>
                  <p className="text-lg text-gray-500">No active alerts at this time.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeView === 'harvest' && (
        <div className="space-y-6">
          {/* AI Harvest Recommendations */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">AI Harvest Scheduling Recommendations</h3>
                <span className="text-sm text-gray-500">{harvestSchedules.length} recommendations</span>
              </div>
            </div>
            <div className="p-6">
              {harvestSchedules.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {harvestSchedules.map((recommendation) => {
                    const scheduledDate = recommendation.recommended_date || recommendation.scheduled_date || recommendation.harvest_date;
                    const expectedYield = recommendation.expected_yield || recommendation.estimated_yield_kg || recommendation.yield_kg;
                    const quality = recommendation.predicted_quality || recommendation.predicted_quality_score;
                    
                    return (
                      <div key={recommendation.id || recommendation.vineyard_id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-lg font-semibold text-gray-900">
                            {recommendation.vineyard || recommendation.vineyard_name}
                          </h4>
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            recommendation.priority === 'urgent' || recommendation.priority === 'high' ? 'bg-red-100 text-red-800' :
                            recommendation.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {recommendation.priority ? 
                              recommendation.priority.charAt(0).toUpperCase() + recommendation.priority.slice(1) + ' Priority' :
                              'Medium Priority'
                            }
                          </span>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-sm text-gray-600">Grape Variety:</span>
                              <div className="font-medium">{recommendation.grape_variety || 'Unknown'}</div>
                            </div>
                            <div>
                              <span className="text-sm text-gray-600">Recommended Date:</span>
                              <div className="font-medium">
                                {scheduledDate ? new Date(scheduledDate).toLocaleDateString() : 'TBD'}
                              </div>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-sm text-gray-600">Expected Yield:</span>
                              <div className="font-medium text-green-600">
                                {expectedYield ? `${(expectedYield / 1000).toFixed(1)} tons` : 'N/A'}
                              </div>
                            </div>
                            <div>
                              <span className="text-sm text-gray-600">Quality Score:</span>
                              <div className="font-medium text-blue-600">
                                {quality ? `${quality.toFixed(1)}%` : 'N/A'}
                              </div>
                            </div>
                          </div>
                          
                          {recommendation.reasoning && (
                            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                              <span className="text-sm text-gray-600">AI Reasoning:</span>
                              <p className="text-sm text-gray-800 mt-1">{recommendation.reasoning}</p>
                            </div>
                          )}
                          
                          {/* Status indicator */}
                          <div className="flex items-center justify-between mt-4">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              recommendation.status === 'completed' ? 'bg-green-100 text-green-800' :
                              recommendation.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                              recommendation.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                              recommendation.status === 'delayed' ? 'bg-red-100 text-red-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {recommendation.status ? 
                                recommendation.status.charAt(0).toUpperCase() + recommendation.status.slice(1) :
                                'Recommended'
                              }
                            </span>
                            
                            {recommendation.days_until_harvest !== undefined && (
                              <span className="text-xs text-gray-500">
                                {recommendation.days_until_harvest > 0 ? `${recommendation.days_until_harvest} days away` :
                                 recommendation.days_until_harvest === 0 ? 'Today' :
                                 `${Math.abs(recommendation.days_until_harvest)} days overdue`}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Grape className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Harvest Recommendations</h3>
                  <p className="text-gray-500">AI harvest recommendations will appear here when available.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeView === 'fermentation' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Fermentation Batches</h3>
                <span className="text-sm text-gray-500">{fermentationStatus.length} active batches</span>
              </div>
            </div>
            {fermentationStatus.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">
                {fermentationStatus.map((batch) => {
                  const latestReading = batch.readings?.[0]; // Assuming readings are ordered by timestamp desc
                  const daysFermenting = batch.start_date ? 
                    Math.floor((new Date() - new Date(batch.start_date)) / (1000 * 60 * 60 * 24)) : 0;
                  
                  return (
                    <div key={batch.id} className="border border-gray-200 rounded-lg p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-gray-900">Batch #{batch.id}</h4>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          batch.current_status === 'CP' ? 'bg-green-100 text-green-800' :
                          batch.current_status === 'AG' ? 'bg-blue-100 text-blue-800' :
                          batch.current_status === 'ML' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-purple-100 text-purple-800'
                        }`}>
                          {batch.current_status === 'PR' ? 'Primary' :
                           batch.current_status === 'ML' ? 'Malolactic' :
                           batch.current_status === 'AG' ? 'Aging' :
                           batch.current_status === 'CP' ? 'Completed' : batch.current_status}
                        </span>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Target Temperature:</span>
                          <span className="text-sm font-medium">{batch.target_temperature}°C</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Target Humidity:</span>
                          <span className="text-sm font-medium">{batch.target_humidity}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Grapes Used:</span>
                          <span className="text-sm font-medium">{batch.grapes_used_kg} kg</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Days Fermenting:</span>
                          <span className="text-sm font-medium">{daysFermenting}</span>
                        </div>
                        {batch.expected_completion_date && (
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Expected Completion:</span>
                            <span className="text-sm font-medium">
                              {new Date(batch.expected_completion_date).toLocaleDateString()}
                            </span>
                          </div>
                        )}
                        {latestReading && (
                          <div className="mt-4 pt-3 border-t border-gray-200">
                            <h5 className="text-sm font-medium text-gray-700 mb-2">Latest Reading:</h5>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div>Temp: {latestReading.temperature}°C</div>
                              <div>Humidity: {latestReading.humidity}%</div>
                              {latestReading.sugar_content && (
                                <div className="col-span-2">Sugar: {latestReading.sugar_content}%</div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center">
                <Thermometer className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Fermentation</h3>
                <p className="text-gray-500">No fermentation batches are currently active.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeView === 'inventory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">Raw Materials</h3>
            <div className="space-y-4">
              {Object.entries(inventoryLevels.raw_materials || {}).map(([item, quantity]) => (
                <div key={item} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-lg font-medium text-gray-700">{item}:</span>
                  <span className="text-lg font-bold text-blue-600">{quantity}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">Finished Wine</h3>
            <div className="space-y-4">
              {Object.entries(inventoryLevels.finished_wine || {}).map(([item, quantity]) => (
                <div key={item} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-lg font-medium text-gray-700">{item}:</span>
                  <span className="text-lg font-bold text-green-600">{quantity} bottles</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}



      {activeView === 'orders' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-gray-900">Orders Management</h3>
                <span className="text-lg font-medium text-gray-500">{Array.isArray(orders) ? orders.length : 0} total orders</span>
              </div>
            </div>
            {Array.isArray(orders) && orders.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Order ID</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Customer</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Product</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Quantity</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Order Date</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {Array.isArray(orders) ? orders.map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-lg font-bold text-blue-600">
                          #{order.id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-lg font-medium text-gray-900">
                          {order.customer_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-lg text-gray-700">
                          {order.product_name || order.product?.name || 'Wine Product'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-lg font-medium text-gray-900">
                          {order.quantity}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-3 py-1 text-sm font-bold rounded-full ${
                            order.status === 'DELIVERED' || order.status === 'WELL_DONE' ? 'bg-green-100 text-green-800' :
                            order.status === 'SHIPPED' ? 'bg-blue-100 text-blue-800' :
                            order.status === 'PROCESSING' ? 'bg-yellow-100 text-yellow-800' :
                            order.status === 'PENDING' ? 'bg-gray-100 text-gray-800' :
                            order.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-lg text-gray-700">
                          {new Date(order.order_date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-lg font-bold text-green-600">
                          ${(order.total_amount || (order.quantity * (order.unit_price || order.product?.unit_price || 25.99))).toFixed(2)}
                        </td>
                      </tr>
                    )) : null}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center">
                <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Orders Found</h3>
                <p className="text-gray-500">No orders have been placed yet.</p>
              </div>
            )}
          </div>
          
          {/* Order Status Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'WELL_DONE'].map((status) => {
              const statusOrders = Array.isArray(orders) ? orders.filter(order => order.status === status) : [];
              const statusColors = {
                'PENDING': 'bg-gray-100 text-gray-800 border-gray-300',
                'PROCESSING': 'bg-yellow-100 text-yellow-800 border-yellow-300',
                'SHIPPED': 'bg-blue-100 text-blue-800 border-blue-300',
                'DELIVERED': 'bg-green-100 text-green-800 border-green-300',
                'WELL_DONE': 'bg-purple-100 text-purple-800 border-purple-300'
              };
              
              return (
                <div key={status} className={`rounded-lg border-2 p-4 ${statusColors[status]}`}>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{statusOrders.length}</div>
                    <div className="text-sm font-medium">{status}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeView === 'sales' && (
        <MarketTrendsReports />
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-xl font-bold mb-4">Export Report</h3>
            <p className="text-gray-600 mb-4">Select which section to export:</p>
            <div className="space-y-2">
              <button
                onClick={() => { handleExportReport('overview'); setShowExportModal(false); }}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded"
              >
                Overview Dashboard
              </button>
              <button
                onClick={() => { handleExportReport('harvest'); setShowExportModal(false); }}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded"
              >
                AI Harvest Recommendations
              </button>
              <button
                onClick={() => { handleExportReport('fermentation'); setShowExportModal(false); }}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded"
              >
                Fermentation Status
              </button>
              <button
                onClick={() => { handleExportReport('inventory'); setShowExportModal(false); }}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded"
              >
                Inventory Levels
              </button>
              <button
                onClick={() => { handleExportReport('orders'); setShowExportModal(false); }}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 rounded"
              >
                Orders Management
              </button>

            </div>
            <div className="flex justify-end space-x-2 mt-6">
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GlobalOperationsDashboard;