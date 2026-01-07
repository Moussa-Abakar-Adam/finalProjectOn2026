import React, { useState, useEffect } from 'react';
import { RefreshCw, LogOut, Menu, Wine, ShoppingCart, Package, Truck, BarChart3 } from 'lucide-react';
import Logo from '../common/Logo';
import ChatButton from '../chat/ChatButton';
import ChatModal from '../chat/ChatModal';
import OverviewTab from './retailertabs/OverviewTab';
import CatalogTab from './retailertabs/CatalogTab';
import OrdersTab from './retailertabs/OrdersTab';
import LogisticsTab from './inventorytabs/LogisticsTab';
import TrackingSearch from '../common/TrackingSearch';
import { RetailerAPI } from '../../api/retailerAPI';

const RetailerDashboard = ({ user, onLogout }) => {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({});
  const [wineCatalog, setWineCatalog] = useState([]);
  const [orders, setOrders] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadDashboardData(),
        loadWineCatalog(),
        loadOrders(),
        loadShipments()
      ]);
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
    setLoading(false);
  };

  const loadDashboardData = async () => {
    try {
      const data = await RetailerAPI.getDashboardData();
      setDashboardData(data);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const loadWineCatalog = async () => {
    try {
      const data = await RetailerAPI.getWineCatalog();
      setWineCatalog(data);
    } catch (error) {
      console.error('Error loading wine catalog:', error);
    }
  };

  const loadOrders = async () => {
    try {
      const data = await RetailerAPI.getOrders();
      setOrders(data);
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  };

  const loadShipments = async () => {
    try {
      const { LogisticsAPI } = await import('../../api/logisticsAPI');
      const data = await LogisticsAPI.getSupplierDeliveries();
      setShipments(data.results || data);
    } catch (error) {
      console.error('Error loading shipments:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  };

  const handleCreateOrder = async (orderData) => {
    try {
      console.log('Creating order with data:', orderData);
      const result = await RetailerAPI.createOrder(orderData);
      console.log('Order created successfully:', result);
      await loadOrders();
      await loadDashboardData();
      return result;
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-white to-emerald-50">
        <div className="text-center">
          <div className="relative">
            <RefreshCw className="w-16 h-16 text-green-600 mx-auto mb-4 animate-spin" />
            <div className="absolute inset-0 w-16 h-16 mx-auto border-4 border-green-200 rounded-full animate-pulse"></div>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Loading VinicAI</h3>
          <p className="text-gray-600">Preparing your retailer dashboard...</p>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'catalog':
        return (
          <CatalogTab
            wineCatalog={wineCatalog}
            formatCurrency={formatCurrency}
            onAddToCart={() => setActiveTab('orders')}
          />
        );
      case 'orders':
        return (
          <OrdersTab
            orders={orders}
            wineCatalog={wineCatalog}
            formatCurrency={formatCurrency}
            onCreateOrder={handleCreateOrder}
            onRefresh={loadOrders}
          />
        );
      case 'tracking':
        return <TrackingSearch shipments={shipments} />;
      case 'logistics':
        return <LogisticsTab />;
      default:
        return (
          <OverviewTab
            dashboardData={dashboardData}
            formatCurrency={formatCurrency}
            orders={orders}
            wineCatalog={wineCatalog}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-white via-slate-50 to-white shadow-lg border-b border-gray-200 sticky top-0 z-40">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-3">
                <Logo className="h-12 w-auto" />
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-green-900 to-emerald-900 bg-clip-text text-transparent">
                    VinicAI
                  </h1>
                  <p className="text-sm text-gray-600">Retailer Dashboard</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-2xl shadow-xl hover:from-gray-700 hover:to-gray-800 transition-all duration-300 transform hover:scale-105 hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                title="Refresh data"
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
        <div className="w-72 bg-gradient-to-b from-green-100/80 to-green-200/70 backdrop-blur-md shadow-2xl border-r border-white/30 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-32 h-32 bg-green-200/20 rounded-full -translate-x-16 -translate-y-16"></div>
          <div className="absolute bottom-0 right-0 w-48 h-48 bg-green-300/20 rounded-full translate-x-24 translate-y-24"></div>
          
          <div className="relative z-10 h-full flex flex-col">
            <div className="p-6 border-b border-white/30">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-white/80 rounded-xl shadow-sm">
                  <Wine className="text-green-600" size={28} />
                </div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-green-700 to-green-800 bg-clip-text text-transparent">
                  Retailer
                </h2>
              </div>
              <p className="text-sm text-green-600/80">Wine Distribution Portal</p>
            </div>
            
            <nav className="flex-1 p-4 overflow-y-auto">
              <div className="space-y-2">
                {[
                  { id: 'overview', label: 'Overview', icon: BarChart3, color: 'text-blue-600' },
                  { id: 'catalog', label: 'Wine Catalog', icon: Wine, color: 'text-purple-600' },
                  { id: 'orders', label: 'Orders', icon: ShoppingCart, color: 'text-orange-600' },
                  { id: 'tracking', label: 'Track Shipment', icon: Package, color: 'text-green-600' },
                  { id: 'logistics', label: 'Logistics & Monitoring', icon: Truck, color: 'text-indigo-600' }
                ].map(({ id, label, icon: Icon, color }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl text-left transition-all duration-300 transform hover:scale-[1.02] ${
                      activeTab === id
                        ? 'bg-white/90 shadow-lg border border-white/50 text-green-700'
                        : 'text-green-600/90 hover:bg-white/50 hover:text-green-700'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${activeTab === id ? 'bg-green-100' : 'bg-white/70'}`}>
                      <Icon size={20} className={activeTab === id ? "text-green-600" : "text-green-500"} />
                    </div>
                    <span className="font-medium">{label}</span>
                    {activeTab === id && (
                      <div className="ml-auto w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    )}
                  </button>
                ))}
              </div>
            </nav>
            
            <ChatButton onOpenChat={() => setIsChatOpen(true)} />
            
            <div className="p-4 border-t border-white/30">
              <div className="flex items-center justify-between text-xs text-green-600/80">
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
    </div>
  );
};

export default RetailerDashboard;