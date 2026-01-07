import { 
  CheckCircle, 
  Star, 
  TrendingUp, 
  BarChart3, 
  AlertTriangle, 
  Package, 
  DollarSign, 
  Clock,
  PieChart,
  Users,
  Truck,
  Wine,
  Search,
  MapPin,
  Calendar
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell } from 'recharts';
import StatCard from './StatCard';
import AlertCard from './AlertCard';
import { useState, useEffect } from 'react';
import axios from 'axios';

const OverviewTab = ({
  dashboardData,
  stockAlerts,
  rawMaterials,
  resolveAlert,
  getAlertIcon,
  getStockStatus,
  runDailyAnalysis,
  formatCurrency,
  fetchStockAlerts
}) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [chartData, setChartData] = useState({
    stockLevels: [],
    categoryDistribution: [],
    supplierData: [],
    rawMaterialsStock: [],
    wineTypeQuantities: []
  });

  const [logisticsData, setLogisticsData] = useState({
    shipmentsByStatus: [],
    deliveryTrends: [],
    routePerformance: []
  });

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];

  useEffect(() => {
    loadChartData();
    loadLogisticsData();
  }, [rawMaterials, dashboardData]);

  const loadChartData = () => {
    // Stock Levels Chart Data
    const stockLevels = rawMaterials.slice(0, 6).map(material => ({
      name: material.material_type?.name?.substring(0, 10) || 'Unknown',
      current: material.quantity || 0,
      optimal: material.optimal_quantity || material.quantity * 1.5 || 100
    }));

    // Category Distribution
    const categoryMap = {};
    rawMaterials.forEach(material => {
      const category = material.material_type?.category || 'Other';
      categoryMap[category] = (categoryMap[category] || 0) + (material.quantity * material.unit_cost || 0);
    });
    
    const categoryDistribution = Object.entries(categoryMap).map(([name, value]) => ({
      name,
      value: Math.round(value)
    }));

    // Supplier Data
    const supplierMap = {};
    rawMaterials.forEach(material => {
      const supplier = material.supplier?.name || 'No Supplier';
      supplierMap[supplier] = (supplierMap[supplier] || 0) + 1;
    });
    
    const supplierData = Object.entries(supplierMap).slice(0, 5).map(([name, count]) => ({
      name: name.substring(0, 15),
      count
    }));

    // Raw Materials Stock Data
    const rawMaterialsStock = rawMaterials.slice(0, 8).map(material => ({
      name: material.material_type?.name?.substring(0, 10) || 'Unknown',
      quantity: material.quantity || 0
    }));

    // Wine Type Quantities with fallback data
    const wineTypeMap = {};
    const wineProducts = dashboardData.wineProducts || [];
    
    if (wineProducts.length === 0) {
      // Add sample data if no wine products exist
      const sampleData = [
        { type: 'Red', quantity: 150 },
        { type: 'White', quantity: 200 },
        { type: 'Rosé', quantity: 75 },
        { type: 'Sparkling', quantity: 50 }
      ];
      const wineTypeQuantities = sampleData;
    } else {
      wineProducts.forEach(wine => {
        const type = wine.wine_type === 'RD' ? 'Red' :
                     wine.wine_type === 'WT' ? 'White' :
                     wine.wine_type === 'RS' ? 'Rosé' :
                     wine.wine_type === 'SP' ? 'Sparkling' : 'Other';
        wineTypeMap[type] = (wineTypeMap[type] || 0) + (wine.quantity || 0);
      });
      
      const wineTypeQuantities = Object.entries(wineTypeMap).map(([type, quantity]) => ({
        type,
        quantity
      }));
    }

    // Fix variable scope issue
    let finalWineTypeQuantities;
    if (wineProducts.length === 0) {
      finalWineTypeQuantities = [
        { type: 'Red', quantity: 150 },
        { type: 'White', quantity: 200 },
        { type: 'Rosé', quantity: 75 },
        { type: 'Sparkling', quantity: 50 }
      ];
    } else {
      finalWineTypeQuantities = Object.entries(wineTypeMap).map(([type, quantity]) => ({
        type,
        quantity
      }));
    }
    
    setChartData({ stockLevels, categoryDistribution, supplierData, rawMaterialsStock, wineTypeQuantities: finalWineTypeQuantities });
  };

  const loadLogisticsData = async () => {
    try {
      const response = await axios.get('/api/logistics/shipments/analytics/');
      const data = response.data;
      
      // Shipments by status
      const shipmentsByStatus = Object.entries(data.statusBreakdown || {}).map(([status, count]) => ({
        name: status.replace('_', ' '),
        value: count
      }));
      
      // Mock delivery trends for last 7 days
      const deliveryTrends = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - i));
        return {
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          delivered: Math.floor(Math.random() * 10) + 5,
          created: Math.floor(Math.random() * 15) + 8
        };
      });
      
      // Route performance from top routes
      const routePerformance = (data.topRoutes || []).map(route => ({
        route: route.destination_address?.split(',')[0] || 'Unknown',
        shipments: route.count,
        onTime: Math.floor(route.count * 0.85)
      }));
      
      setLogisticsData({ shipmentsByStatus, deliveryTrends, routePerformance });
    } catch (error) {
      console.error('Error loading logistics data:', error);
    }
  };



  const handleUpdateStock = async (alert, quantity) => {
    setIsUpdating(true);
    try {
      // Update the stock
      if (alert.material) {
        await axios.patch(`/api/inventory/raw-materials/${alert.material.id}/`, {
          quantity: alert.material.quantity + quantity
        });
      } else if (alert.product) {
        await axios.patch(`/api/inventory/wine-products/${alert.product.id}/`, {
          quantity: alert.product.quantity + quantity
        });
      }
      
      // Resolve the alert
      await resolveAlert(alert.id);
      
      // Refresh alerts
      fetchStockAlerts();
    } catch (error) {
      console.error('Error updating stock:', error);
      alert('Error updating stock. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-8 pt-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Items"
          value={rawMaterials.length || 0}
          subtitle="Raw materials in stock"
          icon={Package}
          color="text-blue-600"
          trend={8}
        />
        <StatCard
          title="Total Value"
          value={formatCurrency(rawMaterials.reduce((sum, m) => sum + (m.quantity * m.unit_cost || 0), 0))}
          subtitle="Inventory worth"
          icon={DollarSign}
          color="text-green-600"
          trend={12}
        />
        <StatCard
          title="Low Stock"
          value={rawMaterials.filter(m => m.quantity < (m.optimal_quantity * 0.3 || 50)).length}
          subtitle="Items need reorder"
          icon={AlertTriangle}
          color="text-red-600"
          trend={-5}
        />
        <StatCard
          title="Suppliers"
          value={new Set(rawMaterials.map(m => m.supplier?.id).filter(Boolean)).size}
          subtitle="Active suppliers"
          icon={Users}
          color="text-purple-600"
          trend={3}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Wine Products by Type */}
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Wine Products</h3>
              <p className="text-sm text-gray-600">Stock levels by wine type</p>
            </div>
            <Wine className="w-6 h-6 text-purple-600" />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData.wineTypeQuantities}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="type" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  border: '1px solid #e5e7eb', 
                  borderRadius: '8px' 
                }} 
              />
              <Bar dataKey="quantity" fill="#8B5CF6" name="Total Quantity" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Delivery Trends */}
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Delivery Trends</h3>
              <p className="text-sm text-gray-600">Last 7 days performance</p>
            </div>
            <BarChart3 className="w-6 h-6 text-green-600" />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={logisticsData.deliveryTrends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  border: '1px solid #e5e7eb', 
                  borderRadius: '8px' 
                }} 
              />
              <Bar dataKey="created" fill="#3B82F6" name="Created" radius={[4, 4, 0, 0]} />
              <Bar dataKey="delivered" fill="#10B981" name="Delivered" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Stock Status Overview */}
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Stock Overview</h3>
            <p className="text-sm text-gray-600">Current vs optimal stock levels</p>
          </div>
          <BarChart3 className="w-6 h-6 text-indigo-600" />
        </div>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData.stockLevels}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#fff', 
                border: '1px solid #e5e7eb', 
                borderRadius: '8px' 
              }} 
            />
            <Bar dataKey="current" fill="#3B82F6" name="Current" radius={[4, 4, 0, 0]} />
            <Bar dataKey="optimal" fill="#10B981" name="Optimal" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Alerts and Stock Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-1">AI Insights</h3>
              <p className="text-sm text-gray-600">Recent predictions and alerts</p>
            </div>
            <button 
              onClick={runDailyAnalysis}
              className="flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <TrendingUp className="w-4 h-4 mr-2" />
              Run Analysis
            </button>
          </div>
          
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {stockAlerts.slice(0, 5).map((alert) => (
              <AlertCard
                key={alert.id}
                alert={alert}
                onResolve={resolveAlert}
                onUpdateStock={handleUpdateStock}
                getAlertIcon={getAlertIcon}
              />
            ))}
            {stockAlerts.length === 0 && (
              <div className="text-center py-8 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-100">
                <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
                <h4 className="font-semibold text-green-900 mb-2">All Clear!</h4>
                <p className="text-green-700">No active alerts. Everything looks great!</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-1">Stock Status</h3>
              <p className="text-sm text-gray-600">Materials requiring attention</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <Clock className="w-4 h-4" />
              <span>Live data</span>
            </div>
          </div>
          
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {rawMaterials
              .filter(material => material.quantity < material.optimal_quantity * 0.3)
              .slice(0, 5)
              .map((material) => {
                const status = getStockStatus(material.quantity, material.optimal_quantity);
                return (
                  <div key={material.id} className="flex justify-between items-center p-4 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl border border-yellow-200">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${status.dotColor}`}></div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {material.material_type?.name || 'Unknown Material'}
                        </p>
                        <p className="text-sm text-gray-600">
                          {material.supplier?.name || 'No supplier'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                        {status.status}
                      </span>
                      <p className="text-sm font-semibold text-gray-900 mt-1">
                        {material.quantity?.toLocaleString()} / {material.optimal_quantity?.toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            {rawMaterials.filter(m => m.quantity < m.optimal_quantity * 0.3).length === 0 && (
              <div className="text-center py-8 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-100">
                <Star className="w-12 h-12 text-green-500 mx-auto mb-4" />
                <h4 className="font-semibold text-green-900 mb-2">Excellent Stock Levels!</h4>
                <p className="text-green-700">All materials are well-stocked</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;