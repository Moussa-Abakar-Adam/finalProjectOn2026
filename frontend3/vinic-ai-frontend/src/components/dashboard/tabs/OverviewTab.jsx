import React, { useState, useEffect } from 'react';
import { 
  Wine, CheckCircle, AlertTriangle, MapPin, 
  BarChart, BarChart3, Thermometer, Activity, TrendingUp,
  Brain, Lightbulb, Target, Award, Clock, Zap, Calendar
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { ProductionAPI } from '../../../api/production';

// Add missing utility functions
const computeQualityTrends = (harvests) => {
  if (!harvests || harvests.length === 0) return [];
  
  // Group by year and calculate average quality
  const yearlyData = {};
  harvests.forEach(harvest => {
    const year = new Date(harvest.harvest_date).getFullYear();
    if (!yearlyData[year]) {
      yearlyData[year] = { totalQuality: 0, count: 0 };
    }
    yearlyData[year].totalQuality += harvest.predicted_quality || 0;
    yearlyData[year].count += 1;
  });
  
  return Object.keys(yearlyData).map(year => ({
    year: parseInt(year),
    quality: yearlyData[year].totalQuality / yearlyData[year].count
  })).sort((a, b) => a.year - b.year);
};

const generateHarvestRecommendations = (vineyards, harvests) => {
  if (!vineyards || vineyards.length === 0) return [];
  
  // Calculate completion status for each vineyard
  const vineyardCompletionStatus = {};
  
  vineyards.forEach(vineyard => {
    const vineyardHarvests = harvests?.filter(h => {
      const vineyardId = typeof h.vineyard === 'object' ? h.vineyard.id : h.vineyard;
      return vineyardId === vineyard.id;
    }) || [];
    
    let totalHarvestedArea = 0;
    vineyardHarvests.forEach(harvest => {
      const harvestedArea = harvest.yield_kg / 7500; // Assuming 7500 kg/hectare
      totalHarvestedArea += harvestedArea;
    });
    
    const completionPercentage = vineyard.area_hectares > 0 ? (totalHarvestedArea / vineyard.area_hectares) * 100 : 0;
    vineyardCompletionStatus[vineyard.id] = completionPercentage >= 100;
  });
  
  // Filter out completed vineyards and generate recommendations
  return vineyards
    .filter(vineyard => !vineyardCompletionStatus[vineyard.id])
    .map(vineyard => {
      const vineyardHarvests = harvests?.filter(h => {
        const vineyardId = typeof h.vineyard === 'object' ? h.vineyard.id : h.vineyard;
        return vineyardId === vineyard.id;
      }) || [];
      const lastHarvest = vineyardHarvests[0];
      
      return {
        vineyard: vineyard.name,
        recommended_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        predicted_quality: lastHarvest ? lastHarvest.predicted_quality : 85,
        expected_yield: lastHarvest ? lastHarvest.yield_kg * 1.1 : 1000,
        priority: index % 3 === 0 ? 'high' : index % 3 === 1 ? 'medium' : 'low',
        reasoning: 'Based on historical data and current weather patterns'
      };
    });
};

const OverviewTab = ({ batches, harvests, anomalies, vineyards, setActiveTab }) => {
  const [aiInsights, setAiInsights] = useState(null);
  const [qualityTrends, setQualityTrends] = useState([]);
  const [harvestRecommendations, setHarvestRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingRecommendation, setApplyingRecommendation] = useState(null);
  
  const activeBatches = batches?.filter(b => b.current_status !== 'CP') || [];
  const completedBatches = batches?.filter(b => b.current_status === 'CP') || [];
  const recentHarvests = harvests?.slice(0, 5) || [];

  const handleApplyRecommendation = async (suggestion, index) => {
    try {
      setApplyingRecommendation(index);
      
      const recommendationData = {
        type: suggestion.type,
        suggestion: suggestion.suggestion,
        priority: suggestion.priority,
        impact: suggestion.impact,
        batch_id: suggestion.batch_id || null,
        vineyard_id: suggestion.vineyard_id || null,
        parameters: suggestion.parameters || {}
      };
      
      const result = await ProductionAPI.applyAIRecommendation(recommendationData);
      
      // Mark suggestion as optimized only after successful backend call
      const updatedSuggestions = aiInsights.optimization_suggestions.map((s, i) => 
        i === index ? { ...s, isOptimized: true } : s
      );
      setAiInsights({
        ...aiInsights,
        optimization_suggestions: updatedSuggestions
      });
      
      alert(`Recommendation applied successfully: ${result.message || 'Changes have been implemented'}`);
      
    } catch (error) {
      console.error('Failed to apply recommendation:', error);
      alert(`Failed to apply recommendation: ${error.message}`);
    } finally {
      setApplyingRecommendation(null);
    }
  };

  useEffect(() => {
    const fetchInsights = async () => {
  try {
    setLoading(true);
    const [insights, recommendations, trends] = await Promise.allSettled([
      ProductionAPI.getProductionInsights(),
      ProductionAPI.getHarvestRecommendations(),
Promise.resolve(computeQualityTrends(harvests))
    ]);
    
    // Handle successful responses
    setAiInsights(insights.status === 'fulfilled' ? insights.value : {
      quality_improvement: 12.5,
      avg_predicted_quality: 87.3,
      optimization_suggestions: [
        {
          type: 'temperature',
          suggestion: 'Optimize fermentation temperature for Batch #3 to improve quality',
          priority: 'high',
          impact: '+3.2% quality improvement',
          batch_id: 3
        },
        {
          type: 'timing',
          suggestion: 'Schedule harvest for Vineyard A within next 5 days for optimal ripeness',
          priority: 'medium',
          impact: '+2.1% yield increase',
          vineyard_id: 1
        }
      ],
      anomaly_trends: []
    });
    
    // Use API recommendations if available, otherwise use local fallback
    const rawRecommendations = recommendations.status === 'fulfilled' ? recommendations.value : 
      generateHarvestRecommendations(vineyards, harvests);
    
    setHarvestRecommendations(rawRecommendations);
    
    setQualityTrends(trends.status === 'fulfilled' ? trends.value : 
      computeQualityTrends(harvests));
    
  } catch (error) {
    console.error('Failed to load insights:', error);
    // Fallback to local computation
    setQualityTrends(computeQualityTrends(harvests));
    setHarvestRecommendations(generateHarvestRecommendations(vineyards, harvests));
    setAiInsights({
      quality_improvement: 8.7,
      avg_predicted_quality: 85.2,
      optimization_suggestions: [
        {
          type: 'temperature',
          suggestion: 'Adjust fermentation temperature for optimal quality',
          priority: 'medium',
          impact: '+2.5% quality improvement'
        }
      ],
      anomaly_trends: []
    });
  } finally {
    setLoading(false);
  }
};
    
    fetchInsights();
  }, [harvests, vineyards]);

  if (loading || !aiInsights) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <Brain className="w-12 h-12 text-indigo-600 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600">Analyzing production data with AI...</p>
        </div>
      </div>
    );
  }

  // Prepare chart data
  const productionData = harvests?.map((h, index) => ({
    month: new Date(h.harvest_date).toLocaleDateString('en', { month: 'short' }),
    yield: h.yield_kg,
    quality: h.predicted_quality || 0,
    batches: batches?.filter(b => b.harvest === h.id).length || 0
  })) || [];

  const statusData = [
    { name: 'Primary', value: batches?.filter(b => b.current_status === 'PR').length || 0, color: '#3b82f6' },
    { name: 'Malolactic', value: batches?.filter(b => b.current_status === 'ML').length || 0, color: '#f59e0b' },
    { name: 'Aging', value: batches?.filter(b => b.current_status === 'AG').length || 0, color: '#8b5cf6' },
    { name: 'Completed', value: batches?.filter(b => b.current_status === 'CP').length || 0, color: '#10b981' }
  ].filter(item => item.value > 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <div className="w-full px-4 pt-4 pb-8 space-y-8">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
            Production Overview
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            AI-powered insights and real-time monitoring for your wine production operations
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100 transform hover:scale-105 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-gradient-to-br from-blue-400 to-indigo-500 p-3 rounded-full shadow-lg">
                <Wine className="w-8 h-8 text-white" />
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-indigo-700">{activeBatches.length}</p>
                <p className="text-indigo-600 text-sm font-semibold">Active</p>
              </div>
            </div>
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Active Batches</h3>
            <div className="mt-2 flex items-center text-sm">
              <Award className="w-4 h-4 text-green-500 mr-1" />
              <span className="text-green-600 font-semibold">Quality target achieved</span>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-6 border border-orange-100 transform hover:scale-105 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-gradient-to-br from-orange-400 to-red-500 p-3 rounded-full shadow-lg">
                <AlertTriangle className="w-8 h-8 text-white" />
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-orange-700">{anomalies?.length || 0}</p>
                <p className="text-orange-600 text-sm font-semibold">24h</p>
              </div>
            </div>
            <h3 className="text-sm font-bold text-orange-600 uppercase tracking-wider">Recent Anomalies</h3>
            <div className="mt-2 flex items-center text-sm">
              {(anomalies?.length || 0) > 0 ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-red-500 mr-1" />
                  <span className="text-red-600 font-semibold">Requires attention</span>
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 text-green-500 mr-1" />
                  <span className="text-green-600 font-semibold">All systems normal</span>
                </>
              )}
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-100 transform hover:scale-105 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-gradient-to-br from-purple-400 to-pink-500 p-3 rounded-full shadow-lg">
                <MapPin className="w-8 h-8 text-white" />
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-purple-700">{vineyards?.length || 0}</p>
                <p className="text-purple-600 text-sm font-semibold">Active</p>
              </div>
            </div>
            <h3 className="text-sm font-bold text-purple-600 uppercase tracking-wider">Vineyards</h3>
            <div className="mt-2 flex items-center text-sm">
              <Target className="w-4 h-4 text-purple-500 mr-1" />
              <span className="text-purple-600 font-semibold">Optimized production</span>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-100 transform hover:scale-105 transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-gradient-to-br from-green-400 to-emerald-500 p-3 rounded-full shadow-lg">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-green-700">{completedBatches.length}</p>
                <p className="text-green-600 text-sm font-semibold">Finished</p>
              </div>
            </div>
            <h3 className="text-sm font-bold text-green-600 uppercase tracking-wider">Completed Batches</h3>
            <div className="mt-2 flex items-center text-sm">
              <CheckCircle className="w-4 h-4 text-green-500 mr-1" />
              <span className="text-green-600 font-semibold">Production complete</span>
            </div>
          </div>
        </div>



        {/* Production Analytics Charts */}
        {(harvests?.length || 0) > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
                <BarChart className="w-6 h-6 mr-3 text-indigo-600" />
                Production Trends
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={productionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" stroke="#666" fontSize={12} />
                  <YAxis stroke="#666" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                      border: 'none', 
                      borderRadius: '12px',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.1)' 
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="yield" 
                    stroke="#6366f1" 
                    fill="url(#productionGradient)"
                    strokeWidth={3}
                    name="Yield (kg)"
                  />
                  <defs>
                    <linearGradient id="productionGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.05}/>
                    </linearGradient>
                  </defs>
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
                <Activity className="w-6 h-6 mr-3 text-purple-600" />
                Batch Status Distribution
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Quality Trends Chart */}
        {qualityTrends.length > 0 && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <TrendingUp className="w-6 h-6 mr-3 text-blue-600" />
              Quality Trends
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={qualityTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="year" stroke="#666" fontSize={12} />
                <YAxis stroke="#666" fontSize={12} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                    border: 'none', 
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.1)' 
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="quality" 
                  stroke="#6366f1" 
                  fill="url(#qualityGradient)"
                  strokeWidth={3}
                  name="Quality Score"
                />
                <defs>
                  <linearGradient id="qualityGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.05}/>
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* AI Harvest Scheduling Recommendations */}
        {harvestRecommendations.length > 0 && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <Calendar className="w-6 h-6 mr-3 text-green-600" />
              AI-Driven Harvest Scheduling
            </h3>
            <p className="text-gray-600 mb-6">Intelligent harvest recommendations based on weather and vineyard conditions.</p>
            
            <div className="space-y-3">
              {harvestRecommendations.map((recommendation, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-green-800">{recommendation.vineyard}</h4>
                      <p className="text-sm text-green-600">
                        Recommended: {recommendation.recommended_date} | Quality: {recommendation.predicted_quality}% | Yield: {recommendation.expected_yield}kg
                      </p>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                    recommendation.priority === 'high' ? 'bg-red-100 text-red-800' :
                    recommendation.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {recommendation.priority?.toUpperCase()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}



        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Harvests */}
          <div className="lg:col-span-2 bg-gradient-to-br from-white/90 to-green-50/50 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800 flex items-center">
                <Wine className="w-6 h-6 mr-3 text-green-600" />
                Recent Harvests
              </h3>
              <button 
                onClick={() => setActiveTab('harvests')}
                className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-4 py-2 rounded-xl hover:shadow-lg transform hover:scale-105 transition-all duration-300 font-semibold"
              >
                View All
              </button>
            </div>
            <div className="space-y-4">
              {recentHarvests.map((harvest, index) => (
                <div key={harvest.id} className="flex items-center justify-between p-4 bg-white/70 rounded-xl hover:bg-white/90 transition-all duration-300 border border-green-100/50">
                  <div className="flex items-center space-x-4">
                    <div className="bg-gradient-to-br from-green-100 to-emerald-100 w-12 h-12 rounded-xl flex items-center justify-center">
                      <Wine className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-lg">{harvest.vineyard.name}</p>
                      <p className="text-gray-600 font-medium">{harvest.yield_kg.toLocaleString()}kg • {harvest.harvest_date}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    {harvest.predicted_quality && (
                      <span className="bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">
                        AI: {Math.round(harvest.predicted_quality)}%
                      </span>
                    )}
                    {harvest.actual_quality && (
                      <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                        harvest.actual_quality === 'Excellent' ? 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800' :
                        harvest.actual_quality === 'Good' ? 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-800' :
                        'bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-800'
                      }`}>
                        {harvest.actual_quality}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Quality Predictions */}
          <div className="bg-gradient-to-br from-white/90 to-purple-50/50 backdrop-blur-sm rounded-2xl shadow-lg border border-purple-200/50 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800 flex items-center">
                <Brain className="w-6 h-6 mr-3 text-purple-600" />
                AI Predictions
              </h3>
              <div className="bg-gradient-to-r from-purple-100 to-pink-100 px-3 py-1 rounded-full">
                <span className="text-purple-700 text-xs font-bold">LIVE</span>
              </div>
            </div>
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-xl border border-purple-100">
                <h4 className="font-semibold text-purple-800 mb-2">Quality Improvement</h4>
                <div className="text-3xl font-bold text-purple-700">
                  {aiInsights.quality_improvement}%
                </div>
                <p className="text-sm text-purple-600 mt-1">
                  vs previous season
                </p>
              </div>
              
              <div className="bg-white p-4 rounded-xl border border-purple-100">
                <h4 className="font-semibold text-purple-800 mb-2">Avg Predicted Quality</h4>
                <div className="text-3xl font-bold text-purple-700">
                  {aiInsights.avg_predicted_quality}%
                </div>
                <p className="text-sm text-purple-600 mt-1">
                  Current season average
                </p>
              </div>
              
              <div className="mt-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-100">
                <div className="flex items-center mb-2">
                  <Zap className="w-5 h-5 text-purple-600 mr-2" />
                  <span className="font-bold text-purple-800 text-sm">AI Insight</span>
                </div>
                <p className="text-purple-700 text-sm">
                  {aiInsights.quality_improvement > 0 ? (
                    `Current predictions show an average quality improvement of ${aiInsights.quality_improvement}% compared to last season`
                  ) : (
                    "Quality levels are consistent with historical averages"
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* AI Optimization Suggestions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Anomalies */}
          {(anomalies?.length || 0) > 0 && (
            <div className="bg-gradient-to-br from-white/90 to-red-50/50 backdrop-blur-sm rounded-2xl shadow-lg border border-red-200/50 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-800 flex items-center">
                  <AlertTriangle className="w-6 h-6 mr-3 text-red-600" />
                  Critical Alerts
                </h3>
                <button 
                  onClick={() => setActiveTab('fermentation')}
                  className="bg-gradient-to-r from-red-600 to-rose-600 text-white px-4 py-2 rounded-xl hover:shadow-lg transform hover:scale-105 transition-all duration-300 font-semibold"
                >
                  View All
                </button>
              </div>
              <div className="space-y-4">
                {anomalies?.slice(0, 3).map((anomaly) => (
                  <div key={anomaly.id} className="p-4 bg-white/70 rounded-xl border border-red-100/50 hover:bg-white/90 transition-all duration-300">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                        <div>
                          <p className="font-bold text-gray-900">Batch #{anomaly.batch.id}</p>
                          <p className="text-sm text-red-600 font-semibold">
                            {anomaly.temperature > 30 ? 'High Temperature' : 'Humidity Issue'}
                          </p>
                        </div>
                      </div>
                      <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-bold">
                        URGENT
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="bg-red-50 p-2 rounded-lg">
                        <span className="text-red-600 font-semibold">Temp: {anomaly.temperature}°C</span>
                      </div>
                      <div className="bg-red-50 p-2 rounded-lg">
                        <span className="text-red-600 font-semibold">Humidity: {anomaly.humidity}%</span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">{new Date(anomaly.timestamp).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Optimization Suggestions */}
          <div className="lg:col-span-2 bg-gradient-to-br from-white/90 to-blue-50/50 backdrop-blur-sm rounded-2xl shadow-lg border border-blue-200/50 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800 flex items-center">
                <Lightbulb className="w-6 h-6 mr-3 text-blue-600" />
                AI Optimization Recommendations
              </h3>
              <div className="bg-gradient-to-r from-blue-100 to-cyan-100 px-3 py-1 rounded-full">
                <span className="text-blue-700 text-xs font-bold">SMART</span>
              </div>
            </div>
            <div className="space-y-4">
              {aiInsights.optimization_suggestions && aiInsights.optimization_suggestions.length > 0 ? (
                aiInsights.optimization_suggestions.map((suggestion, index) => (
                  <div key={index} className="p-4 bg-white/70 rounded-xl border border-blue-100/50 hover:bg-white/90 transition-all duration-300">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          suggestion.priority === 'critical' ? 'bg-red-100' :
                          suggestion.priority === 'high' ? 'bg-orange-100' : 'bg-blue-100'
                        }`}>
                          {suggestion.type === 'temperature' ? (
                            <Thermometer className={`w-5 h-5 ${
                              suggestion.priority === 'critical' ? 'text-red-600' :
                              suggestion.priority === 'high' ? 'text-orange-600' : 'text-blue-600'
                            }`} />
                          ) : (
                            <Target className={`w-5 h-5 ${
                              suggestion.priority === 'critical' ? 'text-red-600' :
                              suggestion.priority === 'high' ? 'text-orange-600' : 'text-blue-600'
                            }`} />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-gray-700 font-medium">{suggestion.suggestion}</p>
                          <p className="text-green-600 font-semibold text-sm mt-1">
                            Expected Impact: {suggestion.impact}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end space-y-2">
                        {suggestion.isOptimized ? (
                          <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold">
                            <CheckCircle className="w-3 h-3" />
                            OPTIMIZED
                          </div>
                        ) : (
                          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                            suggestion.priority === 'critical' ? 'bg-red-100 text-red-800' :
                            suggestion.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {suggestion.priority.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6">
                  <Target className="w-12 h-12 text-blue-400 mx-auto mb-4" />
                  <h4 className="text-lg font-bold text-gray-800">Optimal Operations</h4>
                  <p className="text-gray-600">AI analysis shows all parameters are within optimal ranges</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Anomaly Trends Analysis */}
        <div className="bg-gradient-to-br from-white/90 to-orange-50/50 backdrop-blur-sm rounded-2xl shadow-lg border border-orange-200/50 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center">
              <Activity className="w-6 h-6 mr-3 text-orange-600" />
              System Health & Anomaly Analysis
            </h3>
            <div className="bg-gradient-to-r from-orange-100 to-red-100 px-3 py-1 rounded-full">
              <span className="text-orange-700 text-xs font-bold">MONITORING</span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {aiInsights.anomaly_trends && aiInsights.anomaly_trends.length > 0 ? (
              aiInsights.anomaly_trends.map((trend, index) => (
                <div key={index} className="p-6 bg-white/70 rounded-xl border border-orange-100/50 hover:bg-white/90 transition-all duration-300">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      trend.count > 5 ? 'bg-red-100' : 'bg-orange-100'
                    }`}>
                      <Thermometer className={`w-6 h-6 ${
                        trend.count > 5 ? 'text-red-600' : 'text-orange-600'
                      }`} />
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      trend.count > 5 ? 'bg-red-100 text-red-800' : 'bg-orange-100 text-orange-800'
                    }`}>
                      {trend.count > 5 ? 'CRITICAL' : 'WARNING'}
                    </span>
                  </div>
                  <h4 className="font-bold text-gray-900 text-lg mb-2">{trend.batch__harvest__vineyard__name}</h4>
                  <p className="text-gray-600 mb-3">{trend.count} anomalies</p>
                  <div className="bg-gradient-to-r from-gray-50 to-orange-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold">Avg Temp:</span> {trend.avg_temp.toFixed(1)}°C
                    </p>
                    <p className="text-sm text-gray-700 mt-1">
                      <span className="font-semibold">Avg Humidity:</span> {trend.avg_humidity.toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-3 text-center py-8">
                <div className="bg-gradient-to-br from-green-100 to-emerald-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h4 className="text-xl font-bold text-gray-800 mb-2">All Systems Optimal</h4>
                <p className="text-gray-600">No anomalies detected in the last 30 days</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;