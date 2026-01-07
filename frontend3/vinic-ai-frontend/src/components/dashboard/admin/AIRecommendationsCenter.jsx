import React, { useState, useEffect } from 'react';
import { Brain, CheckCircle, XCircle, Clock, AlertTriangle, TrendingUp, Zap, Download } from 'lucide-react';
import { fetchAIRecommendations, approveAIRecommendation } from '../../../api/adminOperations';

const AIRecommendationsCenter = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    loadRecommendations();
  }, []);

  const loadRecommendations = async () => {
    try {
      setLoading(true);
      
      // Fetch all AI recommendations from different sources
      const [productionInsights, harvestRecommendations, fermentationAnomalies] = await Promise.all([
        fetch('http://localhost:8000/api/production/insights/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.json()).catch(() => ({ suggestions: [] })),
        
        fetch('http://localhost:8000/api/production/harvest-schedules/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.json()).catch(() => ({ results: [] })),
        
        fetch('http://localhost:8000/api/production/anomalies/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.json()).catch(() => [])
      ]);
      
      const allRecommendations = [];
      
      // Process production insights
      if (productionInsights.suggestions) {
        productionInsights.suggestions.forEach((suggestion, index) => {
          allRecommendations.push({
            id: `production_${index}`,
            title: suggestion.suggestion || 'Production Optimization',
            description: `${suggestion.category}: ${suggestion.suggestion}`,
            type: suggestion.type || 'production',
            priority: suggestion.priority || 'medium',
            confidence: 85,
            impact: suggestion.improvement || 'Medium',
            timeline: '1-2 days',
            status: 'pending',
            benefits: [suggestion.impact || 'Optimize production efficiency'],
            data_sources: ['Fermentation Monitoring', 'AI Analysis'],
            created_at: new Date().toLocaleDateString()
          });
        });
      }
      
      // Process harvest recommendations
      if (harvestRecommendations.results) {
        harvestRecommendations.results.forEach((harvest) => {
          if (harvest.reasoning) {
            allRecommendations.push({
              id: `harvest_${harvest.id}`,
              title: `Harvest Recommendation: ${harvest.vineyard || harvest.vineyard_name}`,
              description: harvest.reasoning,
              type: 'harvest',
              priority: harvest.priority || 'medium',
              confidence: 90,
              impact: 'High',
              timeline: harvest.days_until_harvest ? `${harvest.days_until_harvest} days` : 'TBD',
              status: harvest.status === 'completed' ? 'approved' : 'pending',
              benefits: [
                `Expected yield: ${harvest.expected_yield ? (harvest.expected_yield/1000).toFixed(1) : 'N/A'} tons`,
                `Quality score: ${harvest.predicted_quality ? harvest.predicted_quality.toFixed(1) : 'N/A'}%`
              ],
              data_sources: ['Weather Data', 'Soil Analysis', 'Historical Patterns'],
              created_at: new Date(harvest.recommended_date || harvest.harvest_date).toLocaleDateString()
            });
          }
        });
      }
      
      // Process fermentation anomalies
      if (Array.isArray(fermentationAnomalies)) {
        fermentationAnomalies.forEach((anomaly) => {
          if (anomaly.suggestion) {
            allRecommendations.push({
              id: `anomaly_${anomaly.id}`,
              title: `Fermentation Alert: ${anomaly.category}`,
              description: anomaly.suggestion,
              type: 'fermentation',
              priority: anomaly.priority || 'medium',
              confidence: 92,
              impact: anomaly.improvement || 'Medium',
              timeline: 'Immediate',
              status: anomaly.corrected ? 'approved' : 'pending',
              benefits: [anomaly.impact || 'Optimize fermentation process'],
              data_sources: ['Real-time Sensors', 'AI Anomaly Detection'],
              created_at: new Date(anomaly.timestamp).toLocaleDateString()
            });
          }
        });
      }
      
      setRecommendations(allRecommendations);
    } catch (error) {
      console.error('Error loading AI recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (recommendationId) => {
    try {
      await approveAIRecommendation(recommendationId);
      loadRecommendations();
      alert('Recommendation approved and executed');
    } catch (error) {
      console.error('Error approving recommendation:', error);
      alert('Failed to approve recommendation');
    }
  };

  const handleExportPDF = async () => {
    try {
      const { generateAIRecommendationsReport } = await import('../../../utils/pdfReports');
      await generateAIRecommendationsReport(filteredRecommendations);
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('Failed to export PDF report');
    }
  };

  const filteredRecommendations = recommendations.filter(rec => {
    if (filter === 'all') return true;
    return rec.status === filter;
  });

  const getPriorityColor = (priority) => {
    const colors = {
      'critical': 'bg-red-100 text-red-800 border-red-200',
      'high': 'bg-orange-100 text-orange-800 border-orange-200',
      'medium': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'low': 'bg-green-100 text-green-800 border-green-200'
    };
    return colors[priority] || colors.medium;
  };

  const getTypeIcon = (type) => {
    const icons = {
      'harvest': Zap,
      'fermentation': TrendingUp,
      'inventory': AlertTriangle,
      'quality': CheckCircle,
      'maintenance': Clock
    };
    return icons[type] || Brain;
  };

  return (
    <div className="p-6 font-bold text-lg" style={{ fontFamily: 'Times New Roman, serif' }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Brain className="w-8 h-8 text-purple-600" />
          <h2 className="text-4xl font-bold text-gray-900">AI Recommendations Center</h2>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Recommendations</option>
            <option value="pending">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <button
            onClick={handleExportPDF}
            className="flex items-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
          >
            <Download className="w-4 h-4" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl shadow-lg p-8 border border-yellow-200 hover:shadow-xl transition-shadow">
          <div className="flex items-center">
            <Clock className="w-12 h-12 text-yellow-600" />
            <div className="ml-6">
              <p className="text-lg font-bold text-yellow-700">Pending</p>
              <p className="text-4xl font-bold text-yellow-900">
                {recommendations.filter(r => r.status === 'pending').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl shadow-lg p-8 border border-green-200 hover:shadow-xl transition-shadow">
          <div className="flex items-center">
            <CheckCircle className="w-12 h-12 text-green-600" />
            <div className="ml-6">
              <p className="text-lg font-bold text-green-700">Approved</p>
              <p className="text-4xl font-bold text-green-900">
                {recommendations.filter(r => r.status === 'approved').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl shadow-lg p-8 border border-blue-200 hover:shadow-xl transition-shadow">
          <div className="flex items-center">
            <TrendingUp className="w-12 h-12 text-blue-600" />
            <div className="ml-6">
              <p className="text-lg font-bold text-blue-700">Total Recommendations</p>
              <p className="text-4xl font-bold text-blue-900">{recommendations.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl shadow-lg p-8 border border-purple-200 hover:shadow-xl transition-shadow">
          <div className="flex items-center">
            <Brain className="w-12 h-12 text-purple-600" />
            <div className="ml-6">
              <p className="text-lg font-bold text-purple-700">Avg Confidence</p>
              <p className="text-4xl font-bold text-purple-900">
                {recommendations.length > 0 ? Math.round(recommendations.reduce((acc, r) => acc + r.confidence, 0) / recommendations.length) : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations List */}
      <div className="space-y-6">
        {filteredRecommendations.map((recommendation) => {
          const TypeIcon = getTypeIcon(recommendation.type);
          
          return (
            <div key={recommendation.id} className="bg-white rounded-xl shadow-lg border-2 border-gray-200 hover:shadow-xl transition-shadow">
              <div className="p-8">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="p-3 bg-purple-100 rounded-lg">
                      <TypeIcon className="w-6 h-6 text-purple-600" />
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {recommendation.title}
                        </h3>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${getPriorityColor(recommendation.priority)}`}>
                          {recommendation.priority} priority
                        </span>
                        <span className="text-sm text-gray-500">
                          {recommendation.type}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 mb-4">
                        {recommendation.description}
                      </p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-2">Expected Benefits:</h4>
                          <ul className="text-sm text-gray-600 space-y-1">
                            {(recommendation.benefits || []).map((benefit, index) => (
                              <li key={index} className="flex items-center">
                                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                                {benefit}
                              </li>
                            ))}
                          </ul>
                        </div>
                        
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-2">Key Metrics:</h4>
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span className="text-sm text-gray-600">Confidence:</span>
                              <span className="text-sm font-medium">{recommendation.confidence}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-gray-600">Impact:</span>
                              <span className="text-sm font-medium">{recommendation.impact}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-gray-600">Timeline:</span>
                              <span className="text-sm font-medium">{recommendation.timeline}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {recommendation.data_sources && (
                        <div className="mb-4">
                          <h4 className="text-sm font-medium text-gray-900 mb-2">Data Sources:</h4>
                          <div className="flex flex-wrap gap-2">
                            {recommendation.data_sources.map((source, index) => (
                              <span key={index} className="inline-flex px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">
                                {source}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end space-y-2">
                    <span className="text-sm text-gray-500">
                      {recommendation.created_at}
                    </span>
                    


                  </div>
                </div>
                
                {recommendation.execution_details && recommendation.status === 'approved' && (
                  <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
                    <h4 className="text-sm font-medium text-green-900 mb-2">Execution Status:</h4>
                    <p className="text-sm text-green-700">{recommendation.execution_details}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      
      {filteredRecommendations.length === 0 && (
        <div className="text-center py-12">
          <Brain className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No recommendations found</h3>
          <p className="text-gray-500">AI recommendations will appear here when available.</p>
        </div>
      )}
    </div>
  );
};

export default AIRecommendationsCenter;