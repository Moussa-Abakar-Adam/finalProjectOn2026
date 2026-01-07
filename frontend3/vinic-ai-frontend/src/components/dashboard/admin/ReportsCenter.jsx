import React, { useState } from 'react';
import { BarChart3, Download, Calendar, TrendingUp, Users, Database } from 'lucide-react';

const ReportsCenter = () => {
  const [selectedReport, setSelectedReport] = useState('system');
  const [dateRange, setDateRange] = useState('month');

  const reports = [
    { id: 'system', name: 'System Performance', icon: BarChart3, description: 'CPU, Memory, and Disk usage analytics' },
    { id: 'users', name: 'User Activity', icon: Users, description: 'Login patterns and user engagement metrics' },
    { id: 'database', name: 'Database Analytics', icon: Database, description: 'Query performance and storage metrics' },
    { id: 'security', name: 'Security Report', icon: TrendingUp, description: 'Security events and threat analysis' }
  ];

  const systemMetrics = {
    avgCpuUsage: 45,
    avgMemoryUsage: 68,
    avgDiskUsage: 32,
    uptime: '99.8%',
    totalRequests: 125430,
    errorRate: '0.2%'
  };

  const userMetrics = {
    totalUsers: 156,
    activeUsers: 89,
    newUsers: 12,
    avgSessionTime: '24m',
    loginSuccess: '98.5%',
    topLocation: 'California, US'
  };

  const generateReport = () => {
    alert(`Generating ${reports.find(r => r.id === selectedReport)?.name} report for ${dateRange}...`);
  };

  const exportReport = () => {
    alert(`Exporting ${reports.find(r => r.id === selectedReport)?.name} report...`);
  };

  return (
    <div className="p-6 font-bold text-lg" style={{ fontFamily: 'Times New Roman, serif' }}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-4xl font-bold text-gray-900">Reports Center</h2>
        <div className="flex space-x-3">
          <button
            onClick={exportReport}
            className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>
          <button
            onClick={generateReport}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            <BarChart3 className="w-4 h-4" />
            <span>Generate Report</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Report Types */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Types</h3>
            <div className="space-y-2">
              {reports.map((report) => {
                const Icon = report.icon;
                return (
                  <button
                    key={report.id}
                    onClick={() => setSelectedReport(report.id)}
                    className={`w-full flex items-start space-x-3 p-3 rounded-lg text-left transition-colors ${
                      selectedReport === report.id
                        ? 'bg-blue-100 text-blue-700 border-l-4 border-blue-500'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5 mt-0.5" />
                    <div>
                      <p className="font-medium">{report.name}</p>
                      <p className="text-xs opacity-75">{report.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Range Selector */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Date Range</h3>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="day">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="quarter">This Quarter</option>
              <option value="year">This Year</option>
            </select>
          </div>
        </div>

        {/* Report Content */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            {selectedReport === 'system' && (
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-6">System Performance Report</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-3xl font-bold text-blue-600">{systemMetrics.avgCpuUsage}%</p>
                    <p className="text-sm text-gray-600">Avg CPU Usage</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-3xl font-bold text-green-600">{systemMetrics.avgMemoryUsage}%</p>
                    <p className="text-sm text-gray-600">Avg Memory Usage</p>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <p className="text-3xl font-bold text-purple-600">{systemMetrics.avgDiskUsage}%</p>
                    <p className="text-sm text-gray-600">Avg Disk Usage</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{systemMetrics.uptime}</p>
                    <p className="text-sm text-gray-600">System Uptime</p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{systemMetrics.totalRequests.toLocaleString()}</p>
                    <p className="text-sm text-gray-600">Total Requests</p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{systemMetrics.errorRate}</p>
                    <p className="text-sm text-gray-600">Error Rate</p>
                  </div>
                </div>
              </div>
            )}

            {selectedReport === 'users' && (
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-6">User Activity Report</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-3xl font-bold text-blue-600">{userMetrics.totalUsers}</p>
                    <p className="text-sm text-gray-600">Total Users</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-3xl font-bold text-green-600">{userMetrics.activeUsers}</p>
                    <p className="text-sm text-gray-600">Active Users</p>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <p className="text-3xl font-bold text-purple-600">{userMetrics.newUsers}</p>
                    <p className="text-sm text-gray-600">New Users</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{userMetrics.avgSessionTime}</p>
                    <p className="text-sm text-gray-600">Avg Session Time</p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{userMetrics.loginSuccess}</p>
                    <p className="text-sm text-gray-600">Login Success Rate</p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{userMetrics.topLocation}</p>
                    <p className="text-sm text-gray-600">Top Location</p>
                  </div>
                </div>
              </div>
            )}

            {selectedReport === 'database' && (
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-6">Database Analytics Report</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="p-6 border border-gray-200 rounded-lg">
                    <h4 className="text-lg font-medium text-gray-900 mb-4">Query Performance</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Avg Query Time:</span>
                        <span className="font-medium">45ms</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Slow Queries:</span>
                        <span className="font-medium">12</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Queries:</span>
                        <span className="font-medium">1,245,678</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-6 border border-gray-200 rounded-lg">
                    <h4 className="text-lg font-medium text-gray-900 mb-4">Storage Metrics</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Size:</span>
                        <span className="font-medium">5.1 GB</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Growth Rate:</span>
                        <span className="font-medium">+2.3% /month</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Backup Size:</span>
                        <span className="font-medium">4.8 GB</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedReport === 'security' && (
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-6">Security Report</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="p-6 border border-gray-200 rounded-lg">
                    <h4 className="text-lg font-medium text-gray-900 mb-4">Security Events</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Failed Logins:</span>
                        <span className="font-medium text-red-600">23</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Blocked IPs:</span>
                        <span className="font-medium">5</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Security Scans:</span>
                        <span className="font-medium text-green-600">Passed</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-6 border border-gray-200 rounded-lg">
                    <h4 className="text-lg font-medium text-gray-900 mb-4">Threat Analysis</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Risk Level:</span>
                        <span className="font-medium text-green-600">Low</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Vulnerabilities:</span>
                        <span className="font-medium">0</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Last Scan:</span>
                        <span className="font-medium">2024-01-15</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsCenter;