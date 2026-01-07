import React, { useState, useEffect } from 'react';
import { Wine, Plus, X, Calendar, MapPin, Award, BarChart, Trash2, AlertCircle, RefreshCw, CheckCircle, FileText } from 'lucide-react';
import { generateHarvestReport } from '../../../utils/pdfReports';
import { ProductionAPI } from '../../../api/production';

const HarvestsTab = ({ harvests, vineyards, setHarvests, onHarvestUpdate, user }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newHarvest, setNewHarvest] = useState({
    vineyard: '',
    harvest_date: '',
    yield_kg: '',
    brix: '',
    ph: '',
    temp_avg: '',
    rainfall: '',
    notes: ''
  });
  const [selectedQuality, setSelectedQuality] = useState({});
  const [savingQuality, setSavingQuality] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState('');
  const [selectedVineyard, setSelectedVineyard] = useState(null);
  const [vineyardHarvests, setVineyardHarvests] = useState({});
  const [retryCount, setRetryCount] = useState(0);
  const [reportFilter, setReportFilter] = useState('all');

  // Calculate total harvested area for each vineyard and completion status
  useEffect(() => {
    if (!harvests || !vineyards) return;
    
    const harvestsByVineyard = {};
    
    harvests.forEach(harvest => {
      // Handle cases where vineyard data might be missing or could be an ID
      let vineyardId;
      if (typeof harvest.vineyard === 'object' && harvest.vineyard !== null) {
        vineyardId = harvest.vineyard.id;
      } else {
        vineyardId = harvest.vineyard;
      }
      
      if (!vineyardId) return;
      
      if (!harvestsByVineyard[vineyardId]) {
        harvestsByVineyard[vineyardId] = {
          totalYield: 0,
          totalHarvestedArea: 0,
          isCompleted: false
        };
      }
      
      // Convert yield to harvested area (assuming 7500 kg/hectare)
      const harvestedArea = harvest.yield_kg / 7500;
      harvestsByVineyard[vineyardId].totalYield += harvest.yield_kg;
      harvestsByVineyard[vineyardId].totalHarvestedArea += harvestedArea;
    });
    
    // Check completion status for each vineyard
    vineyards.forEach(vineyard => {
      if (harvestsByVineyard[vineyard.id]) {
        const completionPercentage = (harvestsByVineyard[vineyard.id].totalHarvestedArea / vineyard.area_hectares) * 100;
        harvestsByVineyard[vineyard.id].isCompleted = completionPercentage >= 100;
        harvestsByVineyard[vineyard.id].completionPercentage = Math.min(100, completionPercentage);
      }
    });
    
    setVineyardHarvests(harvestsByVineyard);
  }, [harvests, vineyards]);

  // Check authentication status
  const checkAuthStatus = () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setApiError('Authentication required. Please log in again.');
      return false;
    }
    
    // Check if token is expired
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.exp * 1000 < Date.now()) {
        setApiError('Your session has expired. Please log in again.');
        localStorage.removeItem('access_token');
        return false;
      }
    } catch (e) {
      console.error('Token parsing error:', e);
    }
    
    return true;
  };

  const handleVineyardChange = (e) => {
    const vineyardId = e.target.value;
    setNewHarvest(prev => ({ ...prev, vineyard: vineyardId }));
    
    // Find the selected vineyard
    const vineyard = vineyards.find(v => v.id == vineyardId);
    setSelectedVineyard(vineyard);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewHarvest(prev => ({ ...prev, [name]: value }));
  };

  const calculateHarvestCompletion = () => {
    if (!selectedVineyard || !newHarvest.yield_kg) return 0;
    
    const yieldKg = parseFloat(newHarvest.yield_kg);
    const areaHectares = parseFloat(selectedVineyard.area_hectares);
    
    if (!areaHectares || areaHectares <= 0) return 0;
    
    // Calculate current harvested area for this vineyard
    const currentHarvestedArea = vineyardHarvests[selectedVineyard.id]?.totalHarvestedArea || 0;
    
    // Calculate new harvested area from this harvest
    const newHarvestedArea = yieldKg / 7500;
    
    // Total harvested area after this harvest
    const totalHarvestedArea = currentHarvestedArea + newHarvestedArea;
    
    // Calculate completion percentage
    const completion = Math.min(100, (totalHarvestedArea / areaHectares) * 100);
    
    return Math.round(completion);
  };

  const getRemainingArea = () => {
    if (!selectedVineyard) return 0;
    
    const areaHectares = parseFloat(selectedVineyard.area_hectares);
    if (!areaHectares || areaHectares <= 0) return 0;
    
    // Calculate current harvested area for this vineyard
    const currentHarvestedArea = vineyardHarvests[selectedVineyard.id]?.totalHarvestedArea || 0;
    
    // Calculate remaining area
    const remainingArea = areaHectares - currentHarvestedArea;
    
    return Math.max(0, remainingArea);
  };

  const createHarvest = async () => {
    // Check authentication first
    if (!checkAuthStatus()) return;
    
    try {
      setLoading(true);
      setError('');
      
      // Validate inputs
      if (!newHarvest.vineyard) {
        setError('Please select a vineyard');
        return;
      }
      
      if (!newHarvest.harvest_date) {
        setError('Please select a harvest date');
        return;
      }
      
      if (!newHarvest.yield_kg) {
        setError('Please enter a yield amount');
        return;
      }
      
      // Prepare quality metrics
      const qualityMetrics = {};
      if (newHarvest.brix) qualityMetrics.brix = parseFloat(newHarvest.brix);
      if (newHarvest.ph) qualityMetrics.ph = parseFloat(newHarvest.ph);
      
      // Prepare weather data
      const weatherData = {};
      if (newHarvest.temp_avg) weatherData.temp_avg = parseFloat(newHarvest.temp_avg);
      if (newHarvest.rainfall) weatherData.rainfall = parseFloat(newHarvest.rainfall);
      
      // Create payload
      const payload = {
        vineyard: parseInt(newHarvest.vineyard),
        harvest_date: newHarvest.harvest_date,
        yield_kg: parseFloat(newHarvest.yield_kg),
        quality_metrics: qualityMetrics,
        weather_data: weatherData,
        notes: newHarvest.notes
      };
      
      const created = await ProductionAPI.createHarvest(payload);
      setHarvests([...harvests, created]);
      
      // Call parent callback to refresh all dashboard data including vineyards
      if (onHarvestUpdate) {
        onHarvestUpdate();
      }
      
      setShowAddForm(false);
      setNewHarvest({
        vineyard: '',
        harvest_date: '',
        yield_kg: '',
        brix: '',
        ph: '',
        temp_avg: '',
        rainfall: '',
        notes: ''
      });
      setSelectedVineyard(null);
    } catch (err) {
      setError(err.message || 'Failed to create harvest. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const deleteHarvest = async (id) => {
    if (!window.confirm('Are you sure you want to delete this harvest? This action cannot be undone.')) {
      return;
    }
    
    try {
      setLoading(true);
      await ProductionAPI.deleteHarvest(id);
      setHarvests(harvests.filter(h => h.id !== id));
      
      // Call parent callback to refresh all dashboard data
      if (onHarvestUpdate) {
        onHarvestUpdate();
      }
    } catch (err) {
      setError(err.message || 'Failed to delete harvest');
    } finally {
      setLoading(false);
    }
  };

  const handleQualityChange = (harvestId, value) => {
    setSelectedQuality(prev => ({ ...prev, [harvestId]: value }));
  };

  const saveActualQuality = async (harvestId) => {
    try {
      setSavingQuality(true);
      await ProductionAPI.recordActualQuality(harvestId, selectedQuality[harvestId]);
      setHarvests(harvests.map(h => 
        h.id === harvestId ? { ...h, actual_quality: selectedQuality[harvestId] } : h
      ));
      setSelectedQuality(prev => {
        const newState = { ...prev };
        delete newState[harvestId];
        return newState;
      });
    } catch (err) {
      setError(err.message || 'Failed to record quality');
    } finally {
      setSavingQuality(false);
    }
  };

  const getVineyardName = (harvest) => {
    // Handle both object and ID references to vineyard
    if (typeof harvest.vineyard === 'object' && harvest.vineyard !== null) {
      return harvest.vineyard.name || 'Unknown Vineyard';
    } else if (harvest.vineyard) {
      // Find the vineyard by ID
      const vineyard = vineyards.find(v => v.id === harvest.vineyard);
      return vineyard ? vineyard.name : 'Unknown Vineyard';
    }
    return 'Unknown Vineyard';
  };

  const harvestCompletion = calculateHarvestCompletion();
  const remainingArea = getRemainingArea();

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-green-50">
      <div className="max-w-7xl mx-auto p-8 space-y-8">
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
            <strong>Error: </strong> {error}
            <button onClick={() => setError('')} className="absolute top-0 bottom-0 right-0 px-4 py-3">
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {apiError && (
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded relative">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 mr-2" />
              <div>
                <strong>API Connection Issue: </strong> {apiError}
                <div className="mt-2">
                  <button 
                    onClick={() => window.location.reload()}
                    className="flex items-center text-yellow-800 hover:text-yellow-900"
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Try Again
                  </button>
                </div>
              </div>
            </div>
            <button onClick={() => setApiError('')} className="absolute top-0 bottom-0 right-0 px-4 py-3">
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-amber-600 to-green-600 bg-clip-text text-transparent">
              Harvest Management
            </h1>
            <p className="text-gray-600 mt-2">Track and analyze your vineyard harvests with precision and insights</p>
          </div>
          <div className="flex space-x-3">
            <div className="flex items-center space-x-2">
              <select
                value={reportFilter}
                onChange={(e) => setReportFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
              <button 
                onClick={() => {
                  console.log('Generate harvest report clicked', { harvests, vineyards, reportFilter });
                  generateHarvestReport(harvests, vineyards, user, reportFilter);
                }}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl flex items-center space-x-2 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
              >
                <FileText className="w-5 h-5" />
                <span className="font-semibold">Generate Report</span>
              </button>
            </div>
            <button 
              onClick={() => {
                if (!checkAuthStatus()) return;
                setShowAddForm(true);
              }}
              className="bg-gradient-to-r from-amber-600 to-green-600 text-white px-6 py-3 rounded-xl flex items-center space-x-2 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
            >
              <Plus className="w-5 h-5" />
              <span className="font-semibold">Record Harvest</span>
            </button>
          </div>
        </div>

        {/* Harvest Form */}
        {showAddForm && (
          <div className="fixed inset-0 bg-gradient-to-br from-black/60 to-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden border border-gray-100">
              {/* Header */}
              <div className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-8 py-6">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-600/10 to-green-600/10"></div>
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                      <Wine className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        Record New Harvest
                      </h2>
                      <p className="text-slate-300 text-sm mt-1">
                        Track your vineyard harvest with detailed quality metrics
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-all duration-200 hover:scale-105"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* Form Content */}
              <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
                <div className="px-8 py-6">
                  <div className="space-y-8">
                    {/* Vineyard Selection Section */}
                    <div className="bg-gradient-to-br from-amber-50/50 to-orange-50/50 rounded-2xl p-6 border border-amber-100">
                      <div className="flex items-center space-x-3 mb-6">
                        <div className="w-8 h-8 bg-gradient-to-r from-amber-500 to-orange-600 rounded-lg flex items-center justify-center">
                          <MapPin className="w-4 h-4 text-white" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">Vineyard Selection</h3>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="block text-sm font-semibold text-gray-800">Vineyard Source *</label>
                          <select
                            name="vineyard"
                            value={newHarvest.vineyard}
                            onChange={handleVineyardChange}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-amber-100 focus:border-amber-500 hover:border-gray-300"
                            required
                          >
                            <option value="">Select vineyard for harvest...</option>
                            {vineyards && vineyards
                              .filter(vineyard => !vineyardHarvests[vineyard.id]?.isCompleted)
                              .map(vineyard => (
                                <option key={vineyard.id} value={vineyard.id}>
                                  {vineyard.name} ({vineyard.area_hectares} ha) - {vineyard.grape_variety}
                                </option>
                              ))
                            }
                          </select>
                          {selectedVineyard && (
                            <div className="mt-3 p-4 bg-amber-50 rounded-xl border border-amber-200">
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <span className="font-semibold text-amber-800">Total Area:</span>
                                  <span className="text-amber-700 ml-2">{selectedVineyard.area_hectares} hectares</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-amber-800">Remaining:</span>
                                  <span className="text-amber-700 ml-2">{remainingArea.toFixed(2)} hectares</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-amber-800">Grape Variety:</span>
                                  <span className="text-amber-700 ml-2">{selectedVineyard.grape_variety}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-amber-800">Location:</span>
                                  <span className="text-amber-700 ml-2">{selectedVineyard.location}</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Harvest Details Section */}
                    <div className="bg-gradient-to-br from-green-50/50 to-emerald-50/50 rounded-2xl p-6 border border-green-100">
                      <div className="flex items-center space-x-3 mb-6">
                        <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
                          <Calendar className="w-4 h-4 text-white" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">Harvest Details</h3>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="block text-sm font-semibold text-gray-800">Harvest Date *</label>
                          <input
                            name="harvest_date"
                            type="date"
                            value={newHarvest.harvest_date}
                            onChange={handleInputChange}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-green-100 focus:border-green-500 hover:border-gray-300"
                            required
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="block text-sm font-semibold text-gray-800">Yield (kg) *</label>
                          <input
                            name="yield_kg"
                            type="number"
                            step="0.1"
                            value={newHarvest.yield_kg}
                            onChange={handleInputChange}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-green-100 focus:border-green-500 hover:border-gray-300"
                            placeholder="Enter harvest yield in kg"
                            required
                          />
                        </div>
                      </div>

                      {selectedVineyard && newHarvest.yield_kg && (
                        <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-semibold text-blue-800">Harvest Completion Progress</span>
                            <span className="text-sm font-bold text-blue-800">{harvestCompletion}%</span>
                          </div>
                          <div className="w-full bg-blue-200 rounded-full h-3">
                            <div 
                              className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500" 
                              style={{ width: `${harvestCompletion}%` }}
                            ></div>
                          </div>
                          <p className="text-xs text-blue-700 mt-2 font-medium">
                            {harvestCompletion >= 100 ? 
                              "🎉 This harvest will complete the vineyard!" : 
                              `After this harvest, ${(100 - harvestCompletion).toFixed(1)}% of the vineyard will remain`}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Quality Metrics Section */}
                    <div className="bg-gradient-to-br from-purple-50/50 to-pink-50/50 rounded-2xl p-6 border border-purple-100">
                      <div className="flex items-center space-x-3 mb-6">
                        <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                          <Award className="w-4 h-4 text-white" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">Quality Metrics</h3>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="block text-sm font-semibold text-gray-800">Brix Level (°Bx)</label>
                          <input
                            name="brix"
                            type="number"
                            step="0.1"
                            value={newHarvest.brix}
                            onChange={handleInputChange}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300"
                            placeholder="e.g., 22.5"
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="block text-sm font-semibold text-gray-800">pH Level</label>
                          <input
                            name="ph"
                            type="number"
                            step="0.1"
                            value={newHarvest.ph}
                            onChange={handleInputChange}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300"
                            placeholder="e.g., 3.4"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Weather Conditions Section */}
                    <div className="bg-gradient-to-br from-blue-50/50 to-indigo-50/50 rounded-2xl p-6 border border-blue-100">
                      <div className="flex items-center space-x-3 mb-6">
                        <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                          <BarChart className="w-4 h-4 text-white" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">Weather Conditions</h3>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="block text-sm font-semibold text-gray-800">Average Temperature (°C)</label>
                          <input
                            name="temp_avg"
                            type="number"
                            step="0.1"
                            value={newHarvest.temp_avg}
                            onChange={handleInputChange}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 hover:border-gray-300"
                            placeholder="e.g., 25.5"
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="block text-sm font-semibold text-gray-800">Rainfall (mm)</label>
                          <input
                            name="rainfall"
                            type="number"
                            step="0.1"
                            value={newHarvest.rainfall}
                            onChange={handleInputChange}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 hover:border-gray-300"
                            placeholder="e.g., 12.3"
                          />
                        </div>
                      </div>

                      <div className="mt-6">
                        <label className="block text-sm font-semibold text-gray-800 mb-2">Additional Notes</label>
                        <textarea
                          name="notes"
                          value={newHarvest.notes}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 hover:border-gray-300"
                          rows="3"
                          placeholder="Weather conditions, grape quality observations, harvest crew notes, etc."
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="px-8 py-6 bg-gradient-to-r from-gray-50 to-slate-50 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-6 py-3 bg-white border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 flex items-center space-x-2"
                    >
                      <X size={18} />
                      <span>Cancel</span>
                    </button>
                    
                    <button
                      onClick={createHarvest}
                      disabled={loading || !newHarvest.vineyard}
                      className="px-8 py-3 bg-gradient-to-r from-amber-600 to-green-600 text-white rounded-xl font-semibold hover:from-amber-700 hover:to-green-700 transition-all duration-200 flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                      {loading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Recording...</span>
                        </>
                      ) : (
                        <>
                          <Wine size={18} />
                          <span>Record Harvest</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Harvests List */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 overflow-hidden">
          <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-amber-50 to-green-50">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-800">Harvest Records</h3>
              <div className="flex items-center">
                <BarChart className="w-5 h-5 text-gray-600 mr-2" />
                <span className="text-sm text-gray-600">
                  {harvests ? harvests.length : 0} harvests recorded
                </span>
              </div>
            </div>
          </div>
          
          {harvests && harvests.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Vineyard</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Yield</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Completion</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">AI Predicted Quality</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Actual Quality</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {harvests.map((harvest) => (
                    <tr key={harvest.id} className="hover:bg-gradient-to-r hover:from-amber-50/30 hover:to-green-50/30 transition-all duration-300">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="bg-gradient-to-br from-green-100 to-emerald-100 p-2 rounded-full mr-3">
                            <Wine className="w-4 h-4 text-green-600" />
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="font-bold text-gray-900">{getVineyardName(harvest)}</div>
                            {(() => {
                              const vineyardId = typeof harvest.vineyard === 'object' ? harvest.vineyard.id : harvest.vineyard;
                              return vineyardHarvests[vineyardId]?.isCompleted && (
                                <div className="flex items-center gap-1 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-semibold">
                                  <CheckCircle className="w-3 h-3" />
                                  Completed
                                </div>
                              );
                            })()} 
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600 font-medium">{harvest.harvest_date}</td>
                      <td className="px-6 py-4">
                        <span className="bg-gradient-to-r from-amber-100 to-orange-100 text-amber-800 px-3 py-1 rounded-full text-sm font-bold">
                          {harvest.yield_kg.toLocaleString()} kg
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {(() => {
                          const vineyardId = typeof harvest.vineyard === 'object' ? harvest.vineyard.id : harvest.vineyard;
                          const completionPercentage = vineyardHarvests[vineyardId]?.completionPercentage;
                          
                          if (completionPercentage !== undefined) {
                            return (
                              <div className="flex items-center">
                                <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                                  <div 
                                    className={`h-2 rounded-full ${
                                      completionPercentage >= 100 ? 'bg-green-600' : 'bg-blue-600'
                                    }`}
                                    style={{ width: `${Math.min(100, completionPercentage)}%` }}
                                  ></div>
                                </div>
                                <span className={`text-sm font-medium ${
                                  completionPercentage >= 100 ? 'text-green-700' : 'text-gray-700'
                                }`}>
                                  {Math.round(completionPercentage)}%
                                </span>
                                {completionPercentage >= 100 && (
                                  <CheckCircle className="w-4 h-4 text-green-600 ml-2" />
                                )}
                              </div>
                            );
                          }
                          
                          return <span className="text-gray-400 text-sm">N/A</span>;
                        })()} 
                      </td>
                      <td className="px-6 py-4">
                        {harvest.predicted_quality ? (
                          <div className="flex items-center">
                            <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold mr-2">
                              AI: {Math.round(harvest.predicted_quality)}%
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400 font-medium">Calculating...</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {harvest.actual_quality ? (
                          <span className={`px-3 py-1 text-sm font-bold rounded-full ${
                            harvest.actual_quality === 'Excellent' ? 'bg-green-100 text-green-800' :
                            harvest.actual_quality === 'Good' ? 'bg-blue-100 text-blue-800' :
                            harvest.actual_quality === 'Average' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {harvest.actual_quality}
                          </span>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <select
                              value={selectedQuality[harvest.id] || ''}
                              onChange={(e) => handleQualityChange(harvest.id, e.target.value)}
                              className="border border-gray-300 rounded-md px-2 py-1 text-sm"
                              disabled={savingQuality}
                            >
                              <option value="">Select</option>
                              <option value="Poor">Poor</option>
                              <option value="Average">Average</option>
                              <option value="Good">Good</option>
                              <option value="Excellent">Excellent</option>
                            </select>
                            <button
                              onClick={() => saveActualQuality(harvest.id)}
                              disabled={!selectedQuality[harvest.id] || savingQuality}
                              className="text-sm bg-green-600 text-white px-2 py-1 rounded-md disabled:bg-gray-300"
                            >
                              {savingQuality ? 'Saving...' : 'Save'}
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => deleteHarvest(harvest.id)}
                          className="p-2 bg-red-100 text-red-600 rounded-md hover:bg-red-200 transition-colors"
                          title="Delete"
                          disabled={loading}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-20">
              <div className="bg-gradient-to-br from-amber-100 to-green-100 w-32 h-32 rounded-full flex items-center justify-center mx-auto mb-8">
                <Wine className="w-16 h-16 text-amber-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">No harvests recorded yet</h3>
              <p className="text-gray-500 mb-8 text-lg">Begin tracking your vineyard production by recording your first harvest</p>
              <button
                onClick={() => {
                  if (!checkAuthStatus()) return;
                  setShowAddForm(true);
                }}
                className="bg-gradient-to-r from-amber-600 to-green-600 text-white px-8 py-4 rounded-xl hover:shadow-lg transform hover:scale-105 transition-all duration-300 font-semibold text-lg"
              >
                Record First Harvest
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HarvestsTab;