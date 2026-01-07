import React, { useState, useEffect } from 'react';
import { BarChart3, Users, Wine, CheckCircle, Download, Calendar, TrendingUp, DollarSign, Package, AlertCircle, FileText, Eye } from 'lucide-react';
import DashboardHeader from './DashboardHeader';
import ChatButton from '../chat/ChatButton';
import ChatModal from '../chat/ChatModal';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';

const AnalyticsDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [dateRange, setDateRange] = useState('30d');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState([]);
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    loadAnalyticsData();
    loadReports();
  }, [dateRange]);

  const loadAnalyticsData = async () => {
    try {
      // TODO: Replace with actual analytics API endpoint
      setAnalyticsData(null);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadReports = async () => {
    try {
      // TODO: Replace with actual reports API endpoint
      setReports([]);
    } catch (error) {
      console.error('Error loading reports:', error);
    }
  };

  const generateReport = async (reportType) => {
    try {
      alert(`Generating ${reportType} report... This will be downloaded when ready.`);
      // Implement actual report generation
    } catch (error) {
      console.error('Error generating report:', error);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  };

  const formatNumber = (value) => {
    return new Intl.NumberFormat('en-US').format(value);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader user={user} onLogout={onLogout} />
      
      <div className="p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Analytics & Reports</h2>
            <p className="text-gray-600">Real-time insights and automated reporting</p>
          </div>
          <div className="flex items-center space-x-4">
            <select 
              value={dateRange} 
              onChange={(e) => setDateRange(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="1y">Last year</option>
            </select>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-gradient-to-r from-white via-slate-50 to-white border-b border-gray-200 sticky top-0 z-30 shadow-sm mb-6">
          <div className="px-6">
            <div className="flex space-x-1 overflow-x-auto scrollbar-hide">
              {[
                { id: 'overview', label: 'Overview', icon: BarChart3, color: 'text-blue-600', bgColor: 'hover:bg-blue-50' },
                { id: 'financial', label: 'Financial', icon: DollarSign, color: 'text-green-600', bgColor: 'hover:bg-green-50' },
                { id: 'production', label: 'Production', icon: Package, color: 'text-purple-600', bgColor: 'hover:bg-purple-50' },
                { id: 'reports', label: 'Reports', icon: FileText, color: 'text-orange-600', bgColor: 'hover:bg-orange-50' }
              ].map(({ id, label, icon: Icon, color, bgColor }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center space-x-2 px-6 py-4 border-b-3 font-semibold text-sm transition-all duration-300 whitespace-nowrap rounded-t-lg ${
                    activeTab === id
                      ? `border-current ${color} bg-gradient-to-t from-gray-100 via-white to-transparent shadow-sm transform -translate-y-0.5`
                      : `border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 ${bgColor}`
                  }`}
                >
                  <Icon className={`w-5 h-5 ${activeTab === id ? 'animate-pulse' : ''}`} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <DollarSign className="w-8 h-8 text-green-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">Revenue</p>
                      <p className="text-2xl font-bold text-gray-900">{formatCurrency(analyticsData.kpis.revenue.value)}</p>
                    </div>
                  </div>
                  <div className={`flex items-center text-sm ${
                    analyticsData.kpis.revenue.trend === 'up' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    <TrendingUp className="w-4 h-4 mr-1" />
                    {analyticsData.kpis.revenue.change}%
                  </div>
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Users className="w-8 h-8 text-blue-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">Customers</p>
                      <p className="text-2xl font-bold text-gray-900">{formatNumber(analyticsData.kpis.customers.value)}</p>
                    </div>
                  </div>
                  <div className="flex items-center text-sm text-green-600">
                    <TrendingUp className="w-4 h-4 mr-1" />
                    {analyticsData.kpis.customers.change}%
                  </div>
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Wine className="w-8 h-8 text-purple-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">Bottles Sold</p>
                      <p className="text-2xl font-bold text-gray-900">{formatNumber(analyticsData.kpis.bottles_sold.value)}</p>
                    </div>
                  </div>
                  <div className="flex items-center text-sm text-red-600">
                    <AlertCircle className="w-4 h-4 mr-1" />
                    {analyticsData.kpis.bottles_sold.change}%
                  </div>
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <CheckCircle className="w-8 h-8 text-indigo-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">Growth Rate</p>
                      <p className="text-2xl font-bold text-gray-900">{analyticsData.kpis.growth_rate.value}%</p>
                    </div>
                  </div>
                  <div className="flex items-center text-sm text-green-600">
                    <TrendingUp className="w-4 h-4 mr-1" />
                    {analyticsData.kpis.growth_rate.change}%
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Sales Trend</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={analyticsData.salesTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Area type="monotone" dataKey="sales" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.1} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Performance</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={analyticsData.productPerformance}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {analyticsData.productPerformance.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-6">
            {/* Report Generation */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Generate Reports</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => generateReport('financial')}
                  className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                >
                  <div className="text-center">
                    <DollarSign className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <p className="font-medium text-gray-900">Financial Report</p>
                    <p className="text-sm text-gray-500">Revenue, costs, profit analysis</p>
                  </div>
                </button>
                
                <button
                  onClick={() => generateReport('production')}
                  className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors"
                >
                  <div className="text-center">
                    <Package className="w-8 h-8 text-green-600 mx-auto mb-2" />
                    <p className="font-medium text-gray-900">Production Report</p>
                    <p className="text-sm text-gray-500">Output, efficiency, quality metrics</p>
                  </div>
                </button>
                
                <button
                  onClick={() => generateReport('inventory')}
                  className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors"
                >
                  <div className="text-center">
                    <BarChart3 className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                    <p className="font-medium text-gray-900">Inventory Report</p>
                    <p className="text-sm text-gray-500">Stock levels, turnover, alerts</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Recent Reports */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Reports</h3>
              <div className="space-y-3">
                {reports.map((report) => (
                  <div key={report.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center">
                      <FileText className="w-5 h-5 text-gray-400 mr-3" />
                      <div>
                        <p className="font-medium text-gray-900">{report.name}</p>
                        <p className="text-sm text-gray-500">Generated on {report.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        report.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {report.status}
                      </span>
                      <button className="p-2 text-gray-400 hover:text-blue-600">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-gray-400 hover:text-green-600">
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <ChatButton onOpenChat={() => setIsChatOpen(true)} />
      <ChatModal isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
    </div>
  );
};

export default AnalyticsDashboard;