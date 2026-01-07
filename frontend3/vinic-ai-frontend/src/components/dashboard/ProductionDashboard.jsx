import React, { useState, useEffect } from 'react';
import { Wine, BarChart3, MapPin, Activity, X, RefreshCw, LogOut, User, Clock, Shield } from 'lucide-react';
import Logo from '../common/Logo';
import OverviewTab from './tabs/OverviewTab';
import VineyardsTab from './tabs/VineyardsTab';
import HarvestsTab from './tabs/HarvestsTab';
import HarvestSchedulingTab from './tabs/HarvestSchedulingTab';
import FermentationTab from './tabs/FermentationTab';
import EnhancedComplianceTab from './tabs/EnhancedComplianceTab';
import WineAgingTab from './tabs/WineAgingTab';
import ChatButton from '../chat/ChatButton';
import ChatModal from '../chat/ChatModal';

import { ProductionAPI } from '../../api/production';

const API_BASE_URL = 'http://localhost:8000/api';

const ProductionDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [vineyards, setVineyards] = useState([]);
  const [harvests, setHarvests] = useState([]);
  const [fermentationBatches, setBatches] = useState([]);
  const [recentAnomalies, setRecentAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Enhanced API Helper with better error handling
  const apiCall = async (endpoint, options = {}) => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });
      
      if (response.status === 401) {
        localStorage.removeItem('access_token');
        window.location.href = '/login';
        throw new Error('Authentication failed');
      }
      
      if (response.status === 204) return null;
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || data.message || `API Error: ${response.status}`);
      }
      
      return data;
    } catch (error) {
      console.error(`API call failed for ${endpoint}:`, error);
      setError(error.message);
      throw error;
    }
  };

  // Load Dashboard Data
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      
      const [vineyardData, harvestData, batchData, anomalyData] = await Promise.all([
        apiCall('/production/vineyards/').catch(e => {
          console.error('Failed to load vineyards:', e);
          return {results: []};
        }),
        apiCall('/production/harvests/').catch(e => {
          console.error('Failed to load harvests:', e);
          return {results: []};
        }),
        apiCall('/production/fermentation-batches/?expand=harvest.vineyard').catch(e => {
          console.error('Failed to load batches:', e);
          return {results: []};
        }),
        apiCall('/production/fermentation-readings/recent_anomalies/').catch(e => {
          console.error('Failed to load anomalies:', e);
          return {results: []};
        })
      ]);

      // Add safe access to nested properties
      const safeBatches = (batchData.results || batchData).map(batch => ({
        ...batch,
        vineyardName: batch.harvest?.vineyard?.name || 'Unknown Vineyard'
      }));

      setVineyards(vineyardData.results || vineyardData);
      setHarvests(harvestData.results || harvestData);
      setBatches(safeBatches);
      setRecentAnomalies(anomalyData.results || anomalyData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Refresh data function
  const handleRefresh = async () => {
    await loadDashboardData();
  };

  // Dashboard Header Component
  const DashboardHeader = () => (
    <header className="bg-white shadow-lg border-b border-gray-200 sticky top-0 z-40">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <Logo className="h-12 w-auto" />
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-red-800 to-red-600 bg-clip-text text-transparent">
                  Vinic AI
                </h1>
                <p className="text-sm text-gray-600">Production Dashboard</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <button
              onClick={handleRefresh}
              className="p-3 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200"
              title="Refresh data"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            
            <div className="h-8 w-px bg-gray-300"></div>
            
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
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Wine className="w-12 h-12 text-red-800 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600">Loading production dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader />
      <ChatModal isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 mx-6 mt-4 rounded relative">
          <strong>Error: </strong> {error}
          <button onClick={() => setError('')} className="absolute top-0 right-0 mt-3 mr-4">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
      
      <div className="flex h-screen -mt-1">
        {/* Sidebar */}
        <div className="w-72 bg-gradient-to-b from-red-100/80 to-red-200/70 backdrop-blur-md shadow-2xl border-r border-white/30 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-32 h-32 bg-red-200/20 rounded-full -translate-x-16 -translate-y-16"></div>
          <div className="absolute bottom-0 right-0 w-48 h-48 bg-red-300/20 rounded-full translate-x-24 translate-y-24"></div>
          
          <div className="relative z-10 h-full flex flex-col">
            <div className="p-6 border-b border-white/30">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-white/80 rounded-xl shadow-sm">
                  <Wine className="text-red-600" size={28} />
                </div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-red-700 to-red-800 bg-clip-text text-transparent">
                  Production
                </h2>
              </div>
              <p className="text-sm text-red-600/80">Wine Production Management</p>
            </div>
            
            <nav className="flex-1 p-4 overflow-y-auto">
              <div className="space-y-2">
                {[
                  { key: 'overview', label: 'Overview', icon: BarChart3, color: 'text-blue-600' },
                  { key: 'vineyards', label: 'Vineyards', icon: MapPin, color: 'text-green-600' },
                  { key: 'harvests', label: 'Harvests', icon: Wine, color: 'text-purple-600' },
                  { key: 'harvest-scheduling', label: 'AI Harvest Scheduling', icon: Clock, color: 'text-blue-600' },
                  { key: 'fermentation', label: 'Fermentation', icon: Activity, color: 'text-orange-600' },
                  { key: 'compliance', label: 'Compliance', icon: Shield, color: 'text-red-600' }
                ].map(({ key, label, icon: Icon, color }) => (
                  <button
                    key={key}
                    onClick={() => setActiveTab(key)}
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl text-left transition-all duration-300 transform hover:scale-[1.02] ${
                      activeTab === key
                        ? 'bg-white/90 shadow-lg border border-white/50 text-red-700'
                        : 'text-red-600/90 hover:bg-white/50 hover:text-red-700'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${activeTab === key ? 'bg-red-100' : 'bg-white/70'}`}>
                      <Icon size={20} className={activeTab === key ? "text-red-600" : "text-red-500"} />
                    </div>
                    <span className="font-medium">{label}</span>
                    {activeTab === key && (
                      <div className="ml-auto w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    )}
                  </button>
                ))}
              </div>
            </nav>
            
            <div className="p-4">
              <ChatButton onOpenChat={() => setIsChatOpen(true)} />
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full overflow-y-auto px-0 pt-0 pb-6">
        {activeTab === 'overview' && (
          <OverviewTab 
            batches={fermentationBatches} 
            harvests={harvests}
            anomalies={recentAnomalies}
            vineyards={vineyards}
            setActiveTab={setActiveTab}
          />
        )}
        
        {activeTab === 'vineyards' && (
          <VineyardsTab 
            vineyards={vineyards} 
            setVineyards={setVineyards} 
            onVineyardUpdate={loadDashboardData}
            user={user}
          />
        )}
        
        {activeTab === 'harvests' && (
          <HarvestsTab 
            harvests={harvests} 
            vineyards={vineyards}
            setHarvests={setHarvests} 
            onHarvestUpdate={loadDashboardData}
            user={user}
          />
        )}
        
        {activeTab === 'harvest-scheduling' && (
          <HarvestSchedulingTab />
        )}
        
        {activeTab === 'fermentation' && (
          <FermentationTab 
            batches={fermentationBatches}
            setBatches={setBatches}
            harvests={harvests}
            onBatchUpdate={loadDashboardData}
            user={user}
          />
        )}
        
        {activeTab === 'aging' && (
          <WineAgingTab />
        )}
        
        {activeTab === 'compliance' && (
          <EnhancedComplianceTab batches={fermentationBatches} user={user} />
        )}
          </div>
        </div>
      </div>

    </div>
  );
};

export default ProductionDashboard;