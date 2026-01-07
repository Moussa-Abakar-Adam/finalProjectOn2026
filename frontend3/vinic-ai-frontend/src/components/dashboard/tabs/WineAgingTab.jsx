import React, { useState, useEffect } from 'react';
import { Wine, Thermometer, Droplets, AlertCircle, TrendingUp, Clock, BarChart3, Eye } from 'lucide-react';

const WineAgingTab = () => {
  const [agingBatches, setAgingBatches] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [environmentalData, setEnvironmentalData] = useState({});
  const [qualityMetrics, setQualityMetrics] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAgingData();
  }, []);

  const loadAgingData = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      // Load dashboard data
      const dashboardResponse = await fetch('http://localhost:8000/api/inventory/aging/aging-batches/dashboard_data/', {
        headers
      });
      const dashboardData = await dashboardResponse.json();
      
      setQualityMetrics(dashboardData.quality_metrics || {});
      setEnvironmentalData(dashboardData.environmental_data || {});

      // Load active batches
      const batchesResponse = await fetch('http://localhost:8000/api/inventory/aging/aging-batches/active_batches/', {
        headers
      });
      const batchesData = await batchesResponse.json();
      setAgingBatches(batchesData || []);

      // Load active anomalies
      const anomaliesResponse = await fetch('http://localhost:8000/api/inventory/aging/anomalies/active_anomalies/', {
        headers
      });
      const anomaliesData = await anomaliesResponse.json();
      setAnomalies(anomaliesData || []);

    } catch (error) {
      console.error('Error loading aging data:', error);
      // Set default values on error
      setAgingBatches([]);
      setAnomalies([]);
      setEnvironmentalData({ average_temperature: 0, average_humidity: 0, temperature_stability: 0, humidity_stability: 0, air_quality_index: 0 });
      setQualityMetrics({ overall_quality: 0, batches_on_track: 0, batches_with_issues: 0 });
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'aging normally':
      case 'excellent progress':
      case 'resolved':
        return 'bg-green-100 text-green-800';
      case 'temperature alert':
      case 'active':
        return 'bg-yellow-100 text-yellow-800';
      case 'critical issue':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity.toLowerCase()) {
      case 'high':
      case 'critical':
        return 'text-red-600';
      case 'medium':
        return 'text-yellow-600';
      case 'low':
        return 'text-green-600';
      default:
        return 'text-gray-600';
    }
  };

  const calculateProgress = (currentAge, targetDuration) => {
    return Math.min(100, (currentAge / targetDuration) * 100);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Wine Aging Quality Control</h2>
        <div className="flex items-center space-x-2">
          <Wine className="w-6 h-6 text-purple-600" />
          <span className="text-lg font-semibold text-purple-600">{qualityMetrics.overall_quality}% Quality Score</span>
        </div>
      </div>

      {/* Quality Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center">
            <BarChart3 className="w-8 h-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Overall Quality</p>
              <p className="text-2xl font-bold text-gray-900">{qualityMetrics.overall_quality}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center">
            <Clock className="w-8 h-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">On Track</p>
              <p className="text-2xl font-bold text-gray-900">{qualityMetrics.batches_on_track}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center">
            <AlertCircle className="w-8 h-8 text-yellow-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Issues</p>
              <p className="text-2xl font-bold text-gray-900">{qualityMetrics.batches_with_issues}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center">
            <Thermometer className="w-8 h-8 text-purple-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Avg Temp</p>
              <p className="text-2xl font-bold text-gray-900">{environmentalData.average_temperature}°C</p>
            </div>
          </div>
        </div>
      </div>

      {/* Environmental Monitoring */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Environmental Conditions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <Thermometer className="w-6 h-6 text-red-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{environmentalData.average_temperature}°C</p>
            <p className="text-sm text-gray-500">Average Temperature</p>
            <div className="mt-2">
              <div className="bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-red-500 h-2 rounded-full" 
                  style={{ width: `${environmentalData.temperature_stability}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{environmentalData.temperature_stability}% Stability</p>
            </div>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <Droplets className="w-6 h-6 text-blue-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{environmentalData.average_humidity}%</p>
            <p className="text-sm text-gray-500">Average Humidity</p>
            <div className="mt-2">
              <div className="bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full" 
                  style={{ width: `${environmentalData.humidity_stability}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{environmentalData.humidity_stability}% Stability</p>
            </div>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <TrendingUp className="w-6 h-6 text-green-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{environmentalData.air_quality_index}</p>
            <p className="text-sm text-gray-500">Air Quality Index</p>
            <div className="mt-2">
              <div className="bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-500 h-2 rounded-full" 
                  style={{ width: `${environmentalData.air_quality_index}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Excellent</p>
            </div>
          </div>
        </div>
      </div>

      {/* Aging Batches */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Aging Batches</h3>
        <div className="space-y-4">
          {agingBatches.map(batch => {
            const progress = calculateProgress(batch.current_age, batch.target_duration);
            return (
              <div key={batch.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-medium text-gray-900">{batch.batch_number}</h4>
                    <p className="text-sm text-gray-600">{batch.wine_type} • {batch.location}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(batch.current_status)}`}>
                    {batch.current_status}
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900">{batch.target_temperature}°C</p>
                    <p className="text-xs text-gray-500">Target Temp</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900">{batch.target_humidity}%</p>
                    <p className="text-xs text-gray-500">Target Humidity</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900">{batch.target_ph}</p>
                    <p className="text-xs text-gray-500">Target pH</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900">{Math.round(batch.progress_percentage)}%</p>
                    <p className="text-xs text-gray-500">Progress</p>
                  </div>
                </div>

                <div className="mb-3">
                  <div className="flex justify-between text-sm mb-1">
                    <span>Aging Progress</span>
                    <span>{Math.round(batch.current_age_months)}/{batch.target_duration_months} months</span>
                  </div>
                  <div className="bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-purple-500 h-2 rounded-full transition-all duration-300" 
                      style={{ width: `${batch.progress_percentage}%` }}
                    ></div>
                  </div>
                </div>

                <div className="flex justify-between items-center text-sm text-gray-600">
                  <span>Started: {new Date(batch.start_date).toLocaleDateString()}</span>
                  <button className="flex items-center space-x-1 text-blue-600 hover:text-blue-800">
                    <Eye className="w-4 h-4" />
                    <span>View Details</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Anomaly Detection */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Anomaly Detection</h3>
        <div className="space-y-4">
          {anomalies.map(anomaly => (
            <div key={anomaly.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <AlertCircle className={`w-5 h-5 ${getSeverityColor(anomaly.severity)}`} />
                  <h4 className="font-medium text-gray-900">{anomaly.type}</h4>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(anomaly.severity)}`}>
                    {anomaly.severity}
                  </span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(anomaly.status)}`}>
                    {anomaly.status}
                  </span>
                </div>
              </div>

              <p className="text-sm text-gray-600 mb-2">
                Batch: {anomaly.batch_number}
              </p>

              <p className="text-sm text-gray-700 mb-3">{anomaly.description}</p>

              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">
                  Detected: {new Date(anomaly.detected_at).toLocaleString()}
                </span>
                <span className="text-blue-600 font-medium">
                  Action: {anomaly.recommended_action}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WineAgingTab;