import React, { useState, useEffect } from 'react';
import { Calendar, Brain, TrendingUp, AlertTriangle, CheckCircle, Clock, Thermometer, Droplets, Leaf, Target } from 'lucide-react';
import { ProductionAPI } from '../../../api/production';

const HarvestSchedulingTab = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [recommendationsData, schedulesData] = await Promise.all([
        ProductionAPI.getHarvestRecommendations(),
        ProductionAPI.getHarvestSchedules()
      ]);
      
      setRecommendations(recommendationsData);
      setSchedules(schedulesData.results || schedulesData);
    } catch (err) {
      setError(err.message || 'Failed to fetch harvest data');
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getDaysUntilHarvest = (dateString) => {
    const harvestDate = new Date(dateString);
    const today = new Date();
    const diffTime = harvestDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50">
      <div className="max-w-7xl mx-auto p-8 space-y-8">
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
              AI-Driven Harvest Scheduling
            </h1>
            <p className="text-gray-600 mt-2">Intelligent harvest recommendations based on weather and vineyard conditions</p>
          </div>
          <div className="flex items-center space-x-2 bg-blue-100 px-4 py-2 rounded-lg">
            <Brain className="w-5 h-5 text-blue-600" />
            <span className="text-blue-800 font-semibold">AI Powered</span>
          </div>
        </div>

        {/* AI Recommendations Section */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 overflow-hidden">
          <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-green-50 to-blue-50">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-800 flex items-center">
                <Brain className="w-6 h-6 text-blue-600 mr-2" />
                AI Harvest Recommendations
              </h3>
              <span className="text-sm text-gray-600">
                {recommendations.length} recommendations available
              </span>
            </div>
            <p className="text-gray-600 mt-2">Intelligent harvest recommendations based on weather and vineyard conditions</p>
          </div>

          {recommendations.length > 0 ? (
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recommendations.map((rec, index) => (
                  <div key={index} className="bg-gradient-to-br from-green-50 to-blue-50 rounded-xl p-6 border border-green-200 hover:shadow-lg transition-all duration-300">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-white" />
                      </div>
                      <div className={`px-2 py-1 rounded-full text-xs font-bold ${
                        rec.priority === 'high' ? 'bg-red-100 text-red-800' :
                        rec.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {rec.priority?.toUpperCase()}
                      </div>
                    </div>
                    <h4 className="text-lg font-bold text-gray-800 mb-2">{rec.vineyard}</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Date:</span>
                        <span className="font-semibold">{formatDate(rec.recommended_date)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Quality:</span>
                        <span className="font-semibold text-green-600">{rec.predicted_quality}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Yield:</span>
                        <span className="font-semibold text-blue-600">{rec.expected_yield.toLocaleString()}kg</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <Brain className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No AI Recommendations Available</h3>
              <p className="text-gray-500">Add vineyards and harvest data to get AI-powered recommendations</p>
            </div>
          )}
        </div>




      </div>
    </div>
  );
};

export default HarvestSchedulingTab;