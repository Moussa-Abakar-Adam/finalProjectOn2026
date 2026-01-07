import React, { useState, useEffect } from 'react';
import { Users, Settings, Shield, Database, Activity, AlertTriangle, BarChart3, FileText, Bell, UserCheck, Clock, ChevronDown, Search, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import DashboardHeader from './DashboardHeader';
import ChatButton from '../chat/ChatButton';
import ChatModal from '../chat/ChatModal';
import UserAccountManagement from './admin/UserAccountManagement';
import GlobalOperationsDashboard from './admin/GlobalOperationsDashboard';
import AIRecommendationsCenter from './admin/AIRecommendationsCenter';
import AuditLogs from './admin/AuditLogs';
import ReportsCenter from './admin/ReportsCenter';
import SystemSettings from './admin/SystemSettings';
import SecurityCenter from './admin/SecurityCenter';
import { fetchSystemStats } from '../../api/admin';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('accounts');
  const [systemStats, setSystemStats] = useState({
    total_users: 0,
    active_users: 0,
    pending_users: 0
  });
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Check if user has any admin access (permanent or temporary)
  const hasAdminAccess = localStorage.getItem('has_any_admin_access') === 'true' || 
                        localStorage.getItem('is_permanent_admin') === 'true' ||
                        user?.email === 'abakarm974@gmail.com';
  const isPermanentAdmin = localStorage.getItem('is_permanent_admin') === 'true' || 
                          user?.email === 'abakarm974@gmail.com';

  // If no admin access, show access denied
  if (!hasAdminAccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <Shield className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-6">
            You don't have administrator privileges to access this dashboard.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => window.location.href = '/login'}
              className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Login with Different Role
            </button>
            <button
              onClick={logout}
              className="w-full bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  useEffect(() => {
    fetchSystemStatsData();
  }, []);

  const fetchSystemStatsData = async () => {
    try {
      const stats = await fetchSystemStats();
      setSystemStats(stats);
    } catch (error) {
      console.error('Error fetching system stats:', error);
      // Keep zeros when backend is not available
      setSystemStats({
        total_users: 0,
        active_users: 0,
        pending_users: 0
      });
    }
  };

  const tabs = [
    { id: 'accounts', label: 'User Accounts', icon: Users, component: UserAccountManagement },
    { id: 'operations', label: 'Global Operations', icon: BarChart3, component: GlobalOperationsDashboard },
    { id: 'ai', label: 'AI Recommendations', icon: Activity, component: AIRecommendationsCenter },
    { id: 'audit', label: 'Activity Logs', icon: FileText, component: AuditLogs },
    { id: 'security', label: 'Compliances', icon: Shield, component: SecurityCenter }
  ];

  const ActiveComponent = tabs.find(tab => tab.id === activeTab)?.component || UserAccountManagement;

  return (
    <div className="min-h-screen bg-gray-50 font-bold text-lg" style={{ fontFamily: 'Times New Roman, serif' }}>
      <DashboardHeader user={user} onLogout={logout} />
      
      <div className="px-6 py-6">
        {/* Professional Admin Access Info */}
        {!isPermanentAdmin && (
          <div className="bg-white border border-orange-200 rounded-lg p-4 mb-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 text-sm">Temporary Administrator Access</h3>
                <p className="text-sm text-gray-600 mt-1">
                  You have been granted temporary administrator privileges. Access may be revoked by the permanent administrator.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Enhanced Stats Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl shadow-lg border-2 border-blue-200 p-8 transform hover:scale-105 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-bold text-blue-800 uppercase tracking-wide">Total Users</p>
                <p className="text-4xl font-bold text-blue-900 mt-3">{systemStats.total_users}</p>
                <p className="text-base font-bold text-blue-700 mt-2">Registered accounts</p>
              </div>
              <div className="w-16 h-16 bg-blue-200 rounded-2xl flex items-center justify-center shadow-lg">
                <Users className="w-10 h-10 text-blue-700" />
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl shadow-lg border-2 border-green-200 p-8 transform hover:scale-105 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-bold text-green-800 uppercase tracking-wide">Active Users</p>
                <p className="text-4xl font-bold text-green-900 mt-3">{systemStats.active_users}</p>
                <p className="text-base font-bold text-green-700 mt-2">Currently online</p>
              </div>
              <div className="w-16 h-16 bg-green-200 rounded-2xl flex items-center justify-center shadow-lg">
                <UserCheck className="w-10 h-10 text-green-700" />
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl shadow-lg border-2 border-orange-200 p-8 transform hover:scale-105 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-bold text-orange-800 uppercase tracking-wide">Pending Users</p>
                <p className="text-4xl font-bold text-orange-900 mt-3">{systemStats.pending_users}</p>
                <p className="text-base font-bold text-orange-700 mt-2">Awaiting approval</p>
              </div>
              <div className="w-16 h-16 bg-orange-200 rounded-2xl flex items-center justify-center shadow-lg">
                <Clock className="w-10 h-10 text-orange-700" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex h-[calc(100vh-120px)]">
          {/* Professional Sidebar */}
          <div className="w-80 bg-white border-r border-gray-200 shadow-sm flex-shrink-0" style={{ backgroundColor: '#487574' }}>
            <div className="h-full flex flex-col">
              {/* Header */}
              <div className="px-6 py-6 border-b border-gray-100">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                    <Shield className="w-6 h-6 text-[#487574]" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">
                      Administration
                    </h2>
                    <p className="text-base font-bold text-gray-200">System Control Panel</p>
                  </div>
                </div>
              </div>
              
              {/* Navigation */}
              <nav className="flex-1 px-4 py-6 overflow-y-auto">
                <div className="space-y-2">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all duration-200 ${
                          activeTab === tab.id
                            ? 'bg-white text-[#487574] shadow-sm'
                            : 'text-white hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon size={20} className={activeTab === tab.id ? 'text-[#487574]' : 'text-white'} />
                        <span className="font-bold text-lg">{tab.label}</span>
                        {activeTab === tab.id && (
                          <div className="ml-auto w-2 h-2 bg-[#487574] rounded-full"></div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </nav>
              
              {/* Chat Button */}
              <div className="px-4 pb-4">
                <ChatButton onOpenChat={() => setIsChatOpen(true)} />
              </div>
              
              {/* Footer */}

            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 bg-gray-50 font-bold text-lg" style={{ fontFamily: 'Times New Roman, serif' }}>
            <div className="h-full overflow-auto">
              <ActiveComponent />
            </div>
          </div>
        </div>
      </div>
      <ChatModal isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
      
      {/* Footer */}
      <footer className="mt-4 bg-gradient-to-r from-[#487574] to-[#5a8a87] text-white py-6 px-6 mx-6 shadow-lg">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="mb-4 md:mb-0">
            <h3 className="text-xl font-bold">Vinic AI</h3>
            <p className="text-base font-bold opacity-90">Wine Production Intelligence</p>
          </div>
          <div className="text-center md:text-right">
            <p className="text-base font-bold">© 2025 VinicAI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AdminDashboard;