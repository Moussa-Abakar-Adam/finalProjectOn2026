import React, { useState, useEffect } from 'react';
import { 
  X, 
  Thermometer, 
  Droplets, 
  Beaker, 
  Calendar, 
  TrendingUp, 
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BarChart3,
  Eye
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const API_BASE_URL = 'http://localhost:8000/api';

const BatchDetailsModal = ({ batch, isOpen, onClose }) => {
  const [batchDetails, setBatchDetails] = useState(null);
  const [readings, setReadings] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && batch) {
      loadBatchDetails();
    }
  }, [isOpen, batch]);

  const loadBatchDetails = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      const headers = { 'Authorization': `Bearer ${token}` };

      // Load batch monitoring data
      const monitoringResponse = await fetch(
        `${API_BASE_URL}/production/fermentation-batches/${batch.id}/real-time-monitoring/`,
        { headers }
      );
      const monitoringData = await monitoringResponse.json();

      // Load batch insights
      const insightsResponse = await fetch(
        `${API_BASE_URL}/production/fermentation-batches/${batch.id}/insights/`,
        { headers }
      );
      const insightsData = await insightsResponse.json();

      // Load readings
      const readingsResponse = await fetch(
        `${API_BASE_URL}/production/fermentation-readings/?batch=${batch.id}&ordering=-timestamp`,
        { headers }
      );
      const readingsData = await readingsResponse.json();

      setBatchDetails(monitoringData);
      setInsights(insightsData);
      setReadings(readingsData.results || readingsData || []);
    } catch (error) {
      console.error('Error loading batch details:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'PR': 'bg-blue-500',
      'ML': 'bg-orange-500', 
      'AG': 'bg-purple-500',
      'CP': 'bg-green-500'
    };
    return colors[status] || 'bg-gray-500';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'PR': 'Primary Fermentation',
      'ML': 'Malolactic Fermentation',
      'AG': 'Aging',
      'CP': 'Completed'
    };
    return labels[status] || status;
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <Beaker className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Batch #{batch.id} Details</h2>
                <p className="text-blue-100">Complete fermentation analysis and monitoring</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className={`px-4 py-2 rounded-full text-sm font-medium text-white ${getStatusColor(batch.current_status)}`}>
                {getStatusLabel(batch.current_status)}
              </span>
              <button 
                onClick={onClose}
                className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center hover:bg-white/30 transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Loading batch details...</span>
            </div>
          ) : (
            <div className="space-y-8">
              
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border border-blue-200">
                  <div className="flex items-center space-x-3 mb-3">
                    <Calendar className="w-6 h-6 text-blue-600" />
                    <h3 className="font-semibold text-blue-800">Start Date</h3>
                  </div>
                  <p className="text-2xl font-bold text-blue-900">
                    {new Date(batch.start_date).toLocaleDateString()}
                  </p>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6 border border-green-200">
                  <div className="flex items-center space-x-3 mb-3">
                    <TrendingUp className="w-6 h-6 text-green-600" />
                    <h3 className="font-semibold text-green-800">Progress</h3>
                  </div>
                  <p className="text-2xl font-bold text-green-900">{batch.progress || 0}%</p>
                  <div className="w-full bg-green-200 rounded-full h-2 mt-2">
                    <div 
                      className="bg-green-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${batch.progress || 0}%` }}
                    ></div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl p-6 border border-red-200">
                  <div className="flex items-center space-x-3 mb-3">
                    <Thermometer className="w-6 h-6 text-red-600" />
                    <h3 className="font-semibold text-red-800">Target Temp</h3>
                  </div>
                  <p className="text-2xl font-bold text-red-900">{batch.target_temperature}°C</p>
                </div>

                <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-2xl p-6 border border-cyan-200">
                  <div className="flex items-center space-x-3 mb-3">
                    <Droplets className="w-6 h-6 text-cyan-600" />
                    <h3 className="font-semibold text-cyan-800">Target Humidity</h3>
                  </div>
                  <p className="text-2xl font-bold text-cyan-900">{batch.target_humidity}%</p>
                </div>
              </div>

              {/* Current Readings */}
              {batchDetails?.current_reading && (
                <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl p-6 border border-gray-200">
                  <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                    <Activity className="w-6 h-6 text-blue-600 mr-3" />
                    Current Readings
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-red-50 rounded-xl p-4 border border-red-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-red-600 font-medium">Temperature</span>
                        <Thermometer className="w-5 h-5 text-red-500" />
                      </div>
                      <p className="text-3xl font-bold text-red-700">
                        {batchDetails.current_reading.temperature}°C
                      </p>
                      <p className="text-sm text-red-600 mt-1">
                        Target: {batch.target_temperature}°C
                      </p>
                    </div>

                    <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-blue-600 font-medium">Humidity</span>
                        <Droplets className="w-5 h-5 text-blue-500" />
                      </div>
                      <p className="text-3xl font-bold text-blue-700">
                        {batchDetails.current_reading.humidity}%
                      </p>
                      <p className="text-sm text-blue-600 mt-1">
                        Target: {batch.target_humidity}%
                      </p>
                    </div>

                    <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-purple-600 font-medium">Sugar Content</span>
                        <Beaker className="w-5 h-5 text-purple-500" />
                      </div>
                      <p className="text-3xl font-bold text-purple-700">
                        {batchDetails.current_reading.sugar_content || '--'}°Bx
                      </p>
                      <p className="text-sm text-purple-600 mt-1">
                        Last updated: {formatTimestamp(batchDetails.current_reading.timestamp)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Charts */}
              {batchDetails?.chart_data?.timestamps?.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Temperature Chart */}
                  <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                    <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Thermometer className="text-red-500 mr-2" size={20} />
                      Temperature Trend
                    </h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart
                        data={batchDetails.chart_data.timestamps.map((time, index) => ({
                          time: new Date(time).toLocaleDateString(),
                          temperature: batchDetails.chart_data.temperatures[index],
                          target: batch.target_temperature,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="time" />
                        <YAxis />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="temperature"
                          stroke="#ef4444"
                          strokeWidth={2}
                          dot={{ fill: '#ef4444' }}
                        />
                        <Line
                          type="monotone"
                          dataKey="target"
                          stroke="#94a3b8"
                          strokeDasharray="5 5"
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Humidity Chart */}
                  <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                    <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Droplets className="text-blue-500 mr-2" size={20} />
                      Humidity Trend
                    </h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart
                        data={batchDetails.chart_data.timestamps.map((time, index) => ({
                          time: new Date(time).toLocaleDateString(),
                          humidity: batchDetails.chart_data.humidities[index],
                          target: batch.target_humidity,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="time" />
                        <YAxis />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="humidity"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          dot={{ fill: '#3b82f6' }}
                        />
                        <Line
                          type="monotone"
                          dataKey="target"
                          stroke="#94a3b8"
                          strokeDasharray="5 5"
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* AI Insights */}
              {insights && (
                <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl p-6 border border-purple-200">
                  <h3 className="text-xl font-bold text-purple-900 mb-6 flex items-center">
                    <BarChart3 className="w-6 h-6 text-purple-600 mr-3" />
                    AI Analysis & Insights
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white/80 rounded-xl p-4">
                      <h4 className="font-medium text-purple-800 mb-2">Temperature Stability</h4>
                      <div className="text-2xl font-bold text-purple-600 mb-2">
                        {insights.temperature_stability}%
                      </div>
                      <div className="w-full bg-purple-200 rounded-full h-2">
                        <div 
                          className="bg-purple-600 h-2 rounded-full"
                          style={{ width: `${insights.temperature_stability}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    <div className="bg-white/80 rounded-xl p-4">
                      <h4 className="font-medium text-purple-800 mb-2">Humidity Stability</h4>
                      <div className="text-2xl font-bold text-purple-600 mb-2">
                        {insights.humidity_stability}%
                      </div>
                      <div className="w-full bg-purple-200 rounded-full h-2">
                        <div 
                          className="bg-purple-600 h-2 rounded-full"
                          style={{ width: `${insights.humidity_stability}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    <div className="bg-white/80 rounded-xl p-4">
                      <h4 className="font-medium text-purple-800 mb-2">Overall Health</h4>
                      <div className="text-2xl font-bold text-purple-600 mb-2">
                        {insights.progress}%
                      </div>
                      <div className="w-full bg-purple-200 rounded-full h-2">
                        <div 
                          className="bg-purple-600 h-2 rounded-full"
                          style={{ width: `${insights.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Recent Readings */}
              <div className="bg-white rounded-2xl p-6 border border-gray-200">
                <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                  <Clock className="w-6 h-6 text-gray-600 mr-3" />
                  Recent Readings
                </h3>
                
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Timestamp</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Temperature</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Humidity</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Sugar Content</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {readings.slice(0, 10).map((reading) => (
                        <tr key={reading.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm text-gray-600">
                            {formatTimestamp(reading.timestamp)}
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-sm font-medium text-red-600">
                              {reading.temperature}°C
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-sm font-medium text-blue-600">
                              {reading.humidity}%
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-sm font-medium text-purple-600">
                              {reading.sugar_content || '--'}°Bx
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {reading.is_anomaly ? (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                <AlertTriangle className="w-3 h-3 mr-1" />
                                Anomaly
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Normal
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {readings.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Eye className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No readings available for this batch</p>
                  </div>
                )}
              </div>

            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-8 py-4 border-t border-gray-200">
          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default BatchDetailsModal;