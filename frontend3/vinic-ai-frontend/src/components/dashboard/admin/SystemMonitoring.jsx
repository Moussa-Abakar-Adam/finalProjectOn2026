import React, { useState, useEffect } from 'react';
import { Activity, Cpu, HardDrive, Wifi, Server, AlertCircle } from 'lucide-react';
import { fetchSystemMetrics, fetchSystemServices } from '../../../api/admin';

const SystemMonitoring = () => {
  const [systemMetrics, setSystemMetrics] = useState({
    cpu: { usage: 0, status: 'normal' },
    memory: { usage: 0, total: 0, used: 0, status: 'normal' },
    disk: { usage: 0, total: 0, used: 0, status: 'normal' },
    network: { inbound: 0, outbound: 0, status: 'normal' }
  });

  const [services, setServices] = useState([]);

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadMonitoringData();
    const interval = setInterval(loadMonitoringData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadMonitoringData = async () => {
    try {
      setLoading(true);
      const [metricsData, servicesData] = await Promise.all([
        fetchSystemMetrics(),
        fetchSystemServices()
      ]);
      setSystemMetrics(metricsData);
      setServices(servicesData.results || servicesData);
    } catch (error) {
      console.error('Error loading monitoring data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'running': return 'text-green-600 bg-green-100';
      case 'warning': return 'text-yellow-600 bg-yellow-100';
      case 'error': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getLogLevelColor = (level) => {
    switch (level) {
      case 'ERROR': return 'text-red-600 bg-red-100';
      case 'WARN': return 'text-yellow-600 bg-yellow-100';
      case 'INFO': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">System Monitoring</h2>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-green-600 font-medium">System Online</span>
        </div>
      </div>

      {/* System Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Cpu className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-gray-700">CPU Usage</span>
            </div>
            <span className="text-2xl font-bold text-gray-900">{systemMetrics.cpu.usage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${systemMetrics.cpu.usage}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Activity className="w-5 h-5 text-green-600" />
              <span className="text-sm font-medium text-gray-700">Memory</span>
            </div>
            <span className="text-2xl font-bold text-gray-900">{systemMetrics.memory.usage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${systemMetrics.memory.usage}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-2">{systemMetrics.memory.used}GB / {systemMetrics.memory.total}GB</p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <HardDrive className="w-5 h-5 text-purple-600" />
              <span className="text-sm font-medium text-gray-700">Disk Usage</span>
            </div>
            <span className="text-2xl font-bold text-gray-900">{systemMetrics.disk.usage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-purple-600 h-2 rounded-full"
              style={{ width: `${systemMetrics.disk.usage}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-2">{systemMetrics.disk.used}GB / {systemMetrics.disk.total}GB</p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Wifi className="w-5 h-5 text-orange-600" />
              <span className="text-sm font-medium text-gray-700">Network</span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">In:</span>
              <span className="font-medium">{systemMetrics.network.inbound} MB/s</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Out:</span>
              <span className="font-medium">{systemMetrics.network.outbound} MB/s</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Services Status */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Services Status</h3>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {services.map((service, index) => (
                <div key={index} className="flex items-center justify-between p-4 rounded-lg border border-gray-100">
                  <div className="flex items-center space-x-3">
                    <Server className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{service.name}</p>
                      <p className="text-xs text-gray-500">Uptime: {service.uptime}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-xs text-gray-500">CPU: {service.cpu}%</p>
                      <p className="text-xs text-gray-500">RAM: {service.memory}MB</p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(service.status)}`}>
                      {service.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* System Logs */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Recent System Logs</h3>
          </div>
          <div className="p-6">
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {logs.map((log, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 rounded-lg border border-gray-100">
                  <span className={`px-2 py-1 text-xs font-semibold rounded ${getLogLevelColor(log.level)}`}>
                    {log.level}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900">{log.service}</p>
                      <p className="text-xs text-gray-500">{log.timestamp}</p>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{log.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemMonitoring;