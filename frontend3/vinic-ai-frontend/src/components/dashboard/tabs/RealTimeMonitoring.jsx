import React, { useState, useEffect } from 'react';
import { Thermometer, Droplets, Activity, AlertTriangle, RefreshCw } from 'lucide-react';
import { ProductionAPI } from '../../../api/production';

const RealTimeMonitoring = ({ batchId }) => {
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    const fetchReadings = async () => {
      if (!batchId) return;
      
      try {
        setLoading(true);
        const data = await ProductionAPI.getBatchReadings(batchId);
        setReadings(data);
      } catch (error) {
        console.error('Failed to fetch readings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchReadings();

    // Set up auto-refresh if enabled
    let interval;
    if (autoRefresh) {
      interval = setInterval(fetchReadings, 5000); // Refresh every 5 seconds
    }

    return () => clearInterval(interval);
  }, [batchId, autoRefresh]);

  const latestReading = readings[0] || {};

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-900 flex items-center">
          <Activity className="w-6 h-6 mr-2 text-blue-600" />
          Real-time Monitoring
        </h3>
        <button
          onClick={() => setAutoRefresh(!autoRefresh)}
          className={`flex items-center space-x-2 px-3 py-2 rounded-lg ${
            autoRefresh ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
          }`}
        >
          <RefreshCw className="w-4 h-4" />
          <span>Auto-refresh: {autoRefresh ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <Activity className="w-8 h-8 text-gray-400 mx-auto mb-2 animate-spin" />
          <p className="text-gray-600">Loading real-time data...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`p-4 rounded-lg ${
            latestReading.anomaly_detected ? 'bg-red-50 border border-red-200' : 'bg-blue-50'
          }`}>
            <div className="flex items-center mb-2">
              <Thermometer className="w-5 h-5 text-blue-600 mr-2" />
              <span className="font-semibold">Temperature</span>
            </div>
            <div className="text-2xl font-bold">
              {latestReading.temperature || '--'}°C
            </div>
            {latestReading.target_temperature && (
              <div className="text-sm text-gray-600 mt-1">
                Target: {latestReading.target_temperature}°C
              </div>
            )}
          </div>

          <div className={`p-4 rounded-lg ${
            latestReading.anomaly_detected ? 'bg-red-50 border border-red-200' : 'bg-green-50'
          }`}>
            <div className="flex items-center mb-2">
              <Droplets className="w-5 h-5 text-green-600 mr-2" />
              <span className="font-semibold">Humidity</span>
            </div>
            <div className="text-2xl font-bold">
              {latestReading.humidity || '--'}%
            </div>
            {latestReading.target_humidity && (
              <div className="text-sm text-gray-600 mt-1">
                Target: {latestReading.target_humidity}%
              </div>
            )}
          </div>

          <div className="p-4 rounded-lg bg-gray-50">
            <div className="flex items-center mb-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 mr-2" />
              <span className="font-semibold">Status</span>
            </div>
            <div className={`text-lg font-bold ${
              latestReading.anomaly_detected ? 'text-red-600' : 'text-green-600'
            }`}>
              {latestReading.anomaly_detected ? 'ANOMALY DETECTED' : 'NORMAL'}
            </div>
            {latestReading.timestamp && (
              <div className="text-sm text-gray-600 mt-1">
                Last update: {new Date(latestReading.timestamp).toLocaleTimeString()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Anomaly alert */}
      {latestReading.anomaly_detected && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
            <span className="font-semibold text-red-800">AI Anomaly Detection Alert</span>
          </div>
          <p className="text-red-700 mt-1">
            The system has detected unusual fermentation patterns that may require attention.
          </p>
        </div>
      )}
    </div>
  );
};

export default RealTimeMonitoring;