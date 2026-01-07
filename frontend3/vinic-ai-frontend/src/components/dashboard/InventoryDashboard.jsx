// src/components/InventoryDashboard.js
import React, { useState, useEffect } from 'react';
import { 
  RefreshCw, X, Wine, Bell, LogOut, Menu, ChevronDown, TrendingUp, Package, Clock, AlertCircle,
  AlertTriangle, CheckCircle, Star, Calendar, Zap
} from 'lucide-react';
import Logo from '../common/Logo';
import ChatButton from '../chat/ChatButton';
import ChatModal from '../chat/ChatModal';

import OverviewTab from './inventorytabs/OverviewTab';
import RawMaterialsTab from './inventorytabs/RawMaterialsTab';
import WineProductsTab from './inventorytabs/WineProductsTab';
import StockAlertsTab from './inventorytabs/StockAlertsTab';

import Modal from './inventorytabs/Modal';

import { BarChart3 } from "lucide-react";
import { DashboardAPI, StockAlertsAPI, WineProductsAPI } from '../../api/inventoryAPI';
import { OrderDeliveryAPI } from '../../api/api';

const API_BASE_URL = 'http://localhost:8000/api';

const InventoryDashboard = ({ user, onLogout }) => {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({});
  const [rawMaterials, setRawMaterials] = useState([]);
  const [wineProducts, setWineProducts] = useState([]);
  const [stockAlerts, setStockAlerts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [materialTypes, setMaterialTypes] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [currentMaterial, setCurrentMaterial] = useState(null);
  const [currentProduct, setCurrentProduct] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  
  const [materialForm, setMaterialForm] = useState({
    material_type: '',
    supplier: '',
    quantity: '',
    unit_cost: '',
    expiration_date: ''
  });
  
  const [productForm, setProductForm] = useState({
    name: '',
    wine_type: 'RD',
    vintage: new Date().getFullYear(),
    quantity: '',
    unit_price: '',
    min_stock_level: 50
  });

  const getAuthHeaders = () => {
    const token = localStorage.getItem('access_token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      await Promise.all([
        loadDashboardData(),
        loadRawMaterials(),
        loadWineProducts(),
        loadStockAlerts(),
        loadSuppliers(),
        loadMaterialTypes()
      ]);
    } catch (error) {
      console.error('Error loading initial data:', error);
      setFetchError(error.message);
    }
    setLoading(false);
  };

  const loadDashboardData = async () => {
    try {
      const data = await DashboardAPI.getDashboardData();
      setDashboardData(data);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const loadRawMaterials = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/raw-materials/`, {
        headers: getAuthHeaders(),
      });
      if (response.ok) {
        const data = await response.json();
        setRawMaterials(data.results || data);
      } else {
        console.error('Failed to load raw materials:', response.status);
      }
    } catch (error) {
      console.error('Error loading raw materials:', error);
    }
  };

  const loadWineProducts = async () => {
    try {
      const data = await WineProductsAPI.getWineProducts();
      setWineProducts(data.results || data);
    } catch (error) {
      console.error('Error loading wine products:', error);
    }
  };

  const loadStockAlerts = async () => {
    try {
      const data = await StockAlertsAPI.getStockAlerts(false);
      setStockAlerts(data.results || data);
    } catch (error) {
      console.error('Error loading stock alerts:', error);
    }
  };

  const loadSuppliers = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/suppliers/`, {
        headers: getAuthHeaders(),
      });
      if (response.ok) {
        const data = await response.json();
        console.log('Suppliers loaded:', data.results || data);
        setSuppliers(data.results || data);
      } else {
        const errorText = await response.text();
        console.error('Failed to load suppliers:', response.status, errorText);
      }
    } catch (error) {
      console.error('Error loading suppliers:', error);
    }
  };

  const loadMaterialTypes = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/raw-material-types/`, {
        headers: getAuthHeaders(),
      });
      if (response.ok) {
        const data = await response.json();
        console.log('Material types loaded:', data.results || data);
        setMaterialTypes(data.results || data);
      } else {
        const errorText = await response.text();
        console.error('Failed to load material types:', response.status, errorText);
      }
    } catch (error) {
      console.error('Error loading material types:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  };

  const resolveAlert = async (alertId) => {
    try {
      await StockAlertsAPI.resolveAlert(alertId);
      loadStockAlerts();
    } catch (error) {
      console.error('Error resolving alert:', error);
    }
  };

  const runDailyAnalysis = async () => {
    try {
      await DashboardAPI.runDailyAnalysis();
      await handleRefresh();
      alert('AI analysis completed! Inventory updated with predictions.');
    } catch (error) {
      console.error('Error running analysis:', error);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStockStatus = (current, optimal) => {
    if (!optimal || optimal === 0) {
      return { status: 'Unknown', color: 'bg-gray-100 text-gray-800', dotColor: 'bg-gray-500' };
    }
    
    const percentage = (current / optimal) * 100;
    
    if (percentage < 15) return { status: 'Critical', color: 'bg-red-100 text-red-800', dotColor: 'bg-red-500' };
    if (percentage < 30) return { status: 'Low', color: 'bg-yellow-100 text-yellow-800', dotColor: 'bg-yellow-500' };
    return { status: 'Good', color: 'bg-green-100 text-green-800', dotColor: 'bg-green-500' };
  };

  const getWineTypeDisplay = (type) => {
    const types = {
      'RD': 'Red',
      'WT': 'White',
      'RS': 'Rosé',
      'SP': 'Sparkling'
    };
    return types[type] || type;
  };

  const getAlertIcon = (alertType) => {
    switch (alertType) {
      case 'low_stock': 
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'expiring': 
        return <Clock className="w-5 h-5 text-orange-500" />;
      case 'high_demand': 
        return <TrendingUp className="w-5 h-5 text-blue-500" />;
      default: 
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  const openProductModal = (product = null) => {
    console.log('Opening product modal with product:', product);
    setCurrentProduct(product);
    if (product) {
      setProductForm({
        name: product.name || '',
        wine_type: product.wine_type || 'RD',
        vintage: product.vintage || new Date().getFullYear(),
        quantity: product.quantity || '',
        unit_price: product.unit_price || '',
        min_stock_level: product.min_stock_level || 50
      });
    } else {
      setProductForm({
        name: '',
        wine_type: 'RD',
        vintage: new Date().getFullYear(),
        quantity: '',
        unit_price: '',
        min_stock_level: 50
      });
    }
    setShowProductModal(true);
    console.log('Modal should be showing now, showProductModal:', true);
  };

  const deleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this wine product?')) {
      return;
    }
    
    try {
      await WineProductsAPI.deleteWineProduct(productId);
      await loadWineProducts();
      alert('Wine product deleted successfully!');
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete wine product: ' + error.message);
    }
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    try {
      if (currentProduct) {
        await WineProductsAPI.updateWineProduct(currentProduct.id, productForm);
        alert('Wine product updated successfully!');
      } else {
        await WineProductsAPI.createWineProduct(productForm);
        alert('Wine product created successfully!');
      }
      setShowProductModal(false);
      setCurrentProduct(null);
      await loadWineProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Failed to save wine product: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="text-center">
          <div className="relative">
            <RefreshCw className="w-16 h-16 text-blue-600 mx-auto mb-4 animate-spin" />
            <div className="absolute inset-0 w-16 h-16 mx-auto border-4 border-blue-200 rounded-full animate-pulse"></div>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Loading VinicAI</h3>
          <p className="text-gray-600">Preparing your inventory dashboard...</p>
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Loading Error</h3>
          <p className="text-gray-600 mb-4">Failed to load inventory data: {fetchError}</p>
          <button
            onClick={loadInitialData}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'materials':
        return (
          <RawMaterialsTab
            rawMaterials={rawMaterials}
            suppliers={suppliers}
            materialTypes={materialTypes}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            getStockStatus={getStockStatus}
            formatCurrency={formatCurrency}
          />
        );
      case 'products':
        return (
          <WineProductsTab
            wineProducts={wineProducts}
            openProductModal={openProductModal}
            deleteProduct={deleteProduct}
            getWineTypeDisplay={getWineTypeDisplay}
            formatCurrency={formatCurrency}
            user={user}
            onRefresh={loadWineProducts}
          />
        );
      case 'alerts':
        return (
          <StockAlertsTab
            stockAlerts={stockAlerts}
            resolveAlert={resolveAlert}
            getAlertIcon={getAlertIcon}
            runDailyAnalysis={runDailyAnalysis}
          />
        );
      default:
        return (
          <OverviewTab
            dashboardData={dashboardData}
            stockAlerts={stockAlerts}
            rawMaterials={rawMaterials}
            resolveAlert={resolveAlert}
            getAlertIcon={getAlertIcon}
            getStockStatus={getStockStatus}
            runDailyAnalysis={runDailyAnalysis}
            formatCurrency={formatCurrency}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-white via-slate-50 to-white shadow-lg border-b border-gray-200 sticky top-0 z-40">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors lg:hidden"
              >
                <Menu className="w-6 h-6" />
              </button>
              <div className="flex items-center space-x-3">
                <Logo className="h-12 w-auto" />
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-900 to-purple-900 bg-clip-text text-transparent">
                    VinicAI
                  </h1>
                  <p className="text-sm text-gray-600">Inventory Dashboard</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-2xl shadow-xl hover:from-gray-700 hover:to-gray-800 transition-all duration-300 transform hover:scale-105 hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                title="Refresh inventory data"
              >
                <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <div className="w-px h-8 bg-gray-300"></div>
              <span className="text-gray-700 font-medium">{user?.username}</span>
              <button
                onClick={onLogout}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex h-screen">
        {/* Sidebar */}
        <div className="w-72 bg-gradient-to-b from-red-100/80 to-red-200/70 backdrop-blur-md shadow-2xl border-r border-white/30 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-32 h-32 bg-red-200/20 rounded-full -translate-x-16 -translate-y-16"></div>
          <div className="absolute bottom-0 right-0 w-48 h-48 bg-red-300/20 rounded-full translate-x-24 translate-y-24"></div>
          
          <div className="relative z-10 h-full flex flex-col">
            <div className="p-6 border-b border-white/30">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-white/80 rounded-xl shadow-sm">
                  <Package className="text-red-600" size={28} />
                </div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-red-700 to-red-800 bg-clip-text text-transparent">
                  Inventory
                </h2>
              </div>
              <p className="text-sm text-red-600/80">Smart Inventory Management</p>
            </div>
            
            <nav className="flex-1 p-4 overflow-y-auto">
              <div className="space-y-2">
                {[
                  { id: 'overview', label: 'Overview', icon: BarChart3, color: 'text-blue-600' },
                  { id: 'materials', label: 'Raw Materials', icon: Package, color: 'text-green-600' },
                  { id: 'products', label: 'Wine Products', icon: Wine, color: 'text-purple-600' },
                  { id: 'alerts', label: 'AI Alerts', icon: Bell, color: 'text-red-600' }
                ].map(({ id, label, icon: Icon, color }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl text-left transition-all duration-300 transform hover:scale-[1.02] ${
                      activeTab === id
                        ? 'bg-white/90 shadow-lg border border-white/50 text-red-700'
                        : 'text-red-600/90 hover:bg-white/50 hover:text-red-700'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${activeTab === id ? 'bg-red-100' : 'bg-white/70'}`}>
                      <Icon size={20} className={activeTab === id ? "text-red-600" : "text-red-500"} />
                    </div>
                    <span className="font-medium">{label}</span>
                    {id === 'alerts' && stockAlerts.length > 0 && (
                      <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full min-w-[20px] h-5 flex items-center justify-center font-bold">
                        {stockAlerts.length}
                      </span>
                    )}
                    {activeTab === id && (
                      <div className="ml-auto w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    )}
                  </button>
                ))}
              </div>
            </nav>
            
            <div className="p-4 space-y-3">
              <button
                onClick={runDailyAnalysis}
                className="w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl hover:from-emerald-700 hover:to-teal-700 transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-xl font-medium"
                title="Run AI inventory analysis"
              >
                <div className="p-2 bg-white/20 rounded-lg">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <span>AI Analysis</span>
              </button>
              <ChatButton onOpenChat={() => setIsChatOpen(true)} />
            </div>
            
            <div className="p-4 border-t border-white/30">
              <div className="flex items-center justify-between text-xs text-red-600/80">
                <span>VinicAI</span>
                <span>{new Date().toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full overflow-y-auto px-4 pt-0 pb-6">
            <div className="max-w-7xl mx-auto">
              {renderContent()}
            </div>
          </div>
        </div>
      </div>

      <ChatModal isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
      
      {/* Wine Product Modal */}
      <Modal
        isOpen={showProductModal}
        title={currentProduct ? 'Edit Wine Product' : 'Add Wine Product'}
        onClose={() => {
          setShowProductModal(false);
          setCurrentProduct(null);
        }}
      >
          <form onSubmit={handleProductSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-base font-semibold text-gray-800">
                <Wine className="w-5 h-5 text-purple-600" />
                Product Name
              </label>
              <input
                type="text"
                value={productForm.name}
                onChange={(e) => setProductForm({...productForm, name: e.target.value})}
                className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-base font-medium focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200 bg-gray-50 hover:bg-white"
                placeholder="Enter wine product name"
                required
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-base font-semibold text-gray-800">
                  <TrendingUp className="w-5 h-5 text-red-600" />
                  Wine Type
                </label>
                <select
                  value={productForm.wine_type}
                  onChange={(e) => setProductForm({...productForm, wine_type: e.target.value})}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-base font-medium focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200 bg-gray-50 hover:bg-white"
                >
                  <option value="RD">🍷 Red Wine</option>
                  <option value="WT">🥂 White Wine</option>
                  <option value="RS">🍸 Rosé Wine</option>
                  <option value="SP">🍾 Sparkling Wine</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-base font-semibold text-gray-800">
                  <Calendar className="w-5 h-5 text-blue-600" />
                  Vintage Year
                </label>
                <input
                  type="number"
                  value={productForm.vintage}
                  onChange={(e) => setProductForm({...productForm, vintage: parseInt(e.target.value)})}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-base font-medium focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200 bg-gray-50 hover:bg-white"
                  min="1900"
                  max={new Date().getFullYear() + 5}
                  placeholder="2024"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-base font-semibold text-gray-800">
                  <Package className="w-5 h-5 text-green-600" />
                  Quantity (bottles)
                </label>
                <input
                  type="number"
                  value={productForm.quantity}
                  onChange={(e) => setProductForm({...productForm, quantity: parseInt(e.target.value)})}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-base font-medium focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200 bg-gray-50 hover:bg-white"
                  min="0"
                  placeholder="1000"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-base font-semibold text-gray-800">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  Unit Price ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={productForm.unit_price}
                  onChange={(e) => setProductForm({...productForm, unit_price: parseFloat(e.target.value)})}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-base font-medium focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200 bg-gray-50 hover:bg-white"
                  min="0"
                  placeholder="25.99"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-base font-semibold text-gray-800">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
                Minimum Stock Level
              </label>
              <input
                type="number"
                value={productForm.min_stock_level}
                onChange={(e) => setProductForm({...productForm, min_stock_level: parseInt(e.target.value)})}
                className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-base font-medium focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200 bg-gray-50 hover:bg-white"
                min="0"
                placeholder="50"
                required
              />
            </div>
            <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={() => {
                  setShowProductModal(false);
                  setCurrentProduct(null);
                }}
                className="px-8 py-4 text-gray-700 bg-gray-100 border-2 border-gray-200 rounded-2xl hover:bg-gray-200 hover:border-gray-300 transition-all duration-200 font-semibold text-base"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl hover:from-purple-700 hover:to-purple-800 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold text-base flex items-center justify-center space-x-2"
              >
                <CheckCircle className="w-5 h-5" />
                <span>{currentProduct ? 'Update' : 'Create'} Product</span>
              </button>
            </div>
          </form>
      </Modal>
    </div>
  );
};

export default InventoryDashboard;