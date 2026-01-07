import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Thermometer, 
  Droplets, 
  TrendingUp, 
  AlertTriangle,
  Clock,
  Beaker,
  BarChart3,
  Zap,
  Eye,
  Settings,
  PlayCircle,
  PauseCircle,
  CheckCircle2,
  Plus,
  RefreshCw,
  Calendar,
  Gauge,
  EyeOff,
  X,
  Save,
  FileText
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Area, AreaChart } from 'recharts';
import BatchForm from './BatchForm';
import BatchDetailsModal from '../BatchDetailsModal';
import ErrorBoundary from '../../common/ErrorBoundary';
import { generateFermentationAnalyticsReport } from '../../../utils/pdfReports';

const API_BASE_URL = 'http://localhost:8000/api';

const FERMENTATION_STATUS = {
  'PR': { label: 'Primary Fermentation', progress: 25 },
  'ML': { label: 'Malolactic Fermentation', progress: 50 },
  'AG': { label: 'Aging', progress: 75 },
  'CP': { label: 'Completed', progress: 100 }
};

const ProductionAPI = {
  getBatches: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/production/fermentation-batches/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to fetch batches');
    }
    
    const data = await response.json();
    
    return {
      results: data.results || data,
      count: data.count,
      next: data.next,
      previous: data.previous
    };
  },

  getRealTimeMonitoring: async (batchId) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/fermentation-batches/${batchId}/real-time-monitoring/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch monitoring data');
    return await response.json();
  },

  getBatchInsights: async (batchId) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(
      `${API_BASE_URL}/production/fermentation-batches/${batchId}/insights/`,
      {
        headers: { 'Authorization': `Bearer ${token}` }
      }
    );
    if (!response.ok) throw new Error('Failed to fetch batch insights');
    return await response.json();
  },

  getRecentAnomalies: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/fermentation-readings/recent_anomalies/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch anomalies');
    return await response.json();
  },

  getProductionInsights: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/production-insights/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch production insights');
    return await response.json();
  },

  getRawMaterials: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/inventory/raw-materials/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!response.ok) throw new Error('Failed to fetch raw materials');
    
    const data = await response.json();
    
    return {
      results: data.results || data,
      count: data.count,
      next: data.next,
      previous: data.previous
    };
  },

  markAnomalyCorrected: async (readingId) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/fermentation-readings/${readingId}/mark_corrected/`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to mark anomaly');
    }
    return await response.json();
  },

  patchBatch: async (id, data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/fermentation-batches/${id}/`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to update batch');
    }
    return await response.json();
  },

  addReading: async (batchId, data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/fermentation-readings/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ...data,
        batch: batchId
      })
    });
    if (!response.ok) {
      let errorMessage = 'Failed to add reading';
      try {
        const error = await response.json();
        errorMessage = error.detail || error.message || errorMessage;
      } catch (e) {
        errorMessage = `Server error: ${response.status} ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  },

  deleteBatch: async (batchId) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/fermentation-batches/${batchId}/`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to delete batch');
    }
    return true;
  }
};

// AnomalyAdjustmentForm Component
const AnomalyAdjustmentForm = ({ anomaly, batches, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    temperature: anomaly.type === 'temperature' ? anomaly.current_value : '',
    humidity: anomaly.type === 'humidity' ? anomaly.current_value : '',
    adjustment_type: 'set_target' // 'set_target' or 'adjust_by'
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      let adjustedValue;
      if (formData.adjustment_type === 'set_target') {
        adjustedValue = parseFloat(anomaly.target_value);
      } else {
        if (anomaly.type === 'temperature') {
          adjustedValue = parseFloat(formData.temperature);
        } else {
          adjustedValue = parseFloat(formData.humidity);
        }
      }

      // Get the batch to find current readings
      const batch = batches.find(b => b.id === anomaly.batch);
      const lastReading = batch?.readings?.[0];
      
      await ProductionAPI.addReading(anomaly.batch, {
        temperature: anomaly.type === 'temperature' ? adjustedValue : (lastReading?.temperature || batch?.target_temperature || 22),
        humidity: anomaly.type === 'humidity' ? adjustedValue : (lastReading?.humidity || batch?.target_humidity || 75),
        sugar_content: null
      });

      setTimeout(() => {
        onSave();
      }, 500);
      setFormData({ temperature: '', humidity: '', adjustment_type: 'set_target' });
    } catch (error) {
      console.error('Error adjusting anomaly:', error);
      alert('Failed to adjust anomaly: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-white to-red-50/30 rounded-3xl shadow-2xl border border-white/50 w-full max-w-lg backdrop-blur-sm">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-600 to-orange-600 px-8 py-6 rounded-t-3xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Settings className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Adjust Anomaly</h3>
                <p className="text-red-100 text-sm">Batch #{anomaly.batch} - {anomaly.type}</p>
              </div>
            </div>
            <button 
              onClick={onCancel} 
              className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center hover:bg-white/30 transition-colors"
            >
              <X size={18} className="text-white" />
            </button>
          </div>
        </div>
        
        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {/* Current vs Target Info */}
          <div className="bg-red-50 p-4 rounded-xl border border-red-200">
            <h4 className="font-semibold text-red-800 mb-2">Anomaly Details</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-red-600">Current:</span>
                <span className="ml-2 font-bold text-red-800">{anomaly.current_value}{anomaly.type === 'temperature' ? '°C' : '%'}</span>
              </div>
              <div>
                <span className="text-red-600">Target:</span>
                <span className="ml-2 font-bold text-green-800">{anomaly.target_value}{anomaly.type === 'temperature' ? '°C' : '%'}</span>
              </div>
            </div>
          </div>

          {/* Adjustment Type */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-gray-800">Adjustment Method</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="adjustment_type"
                  value="set_target"
                  checked={formData.adjustment_type === 'set_target'}
                  onChange={handleChange}
                  className="text-red-600"
                />
                <span className="text-sm">Set to Target ({anomaly.target_value}{anomaly.type === 'temperature' ? '°C' : '%'})</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="adjustment_type"
                  value="custom"
                  checked={formData.adjustment_type === 'custom'}
                  onChange={handleChange}
                  className="text-red-600"
                />
                <span className="text-sm">Custom Value</span>
              </label>
            </div>
          </div>

          {/* Custom Value Input */}
          {formData.adjustment_type === 'custom' && (
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                {anomaly.type === 'temperature' ? (
                  <><Thermometer size={16} className="text-red-500" /> New Temperature (°C)</>
                ) : (
                  <><Droplets size={16} className="text-blue-500" /> New Humidity (%)</>
                )}
              </label>
              <input
                type="number"
                step="0.1"
                name={anomaly.type}
                value={formData[anomaly.type]}
                onChange={handleChange}
                placeholder={`Enter new ${anomaly.type}`}
                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-500 hover:border-gray-300"
                required
              />
            </div>
          )}
          
          {/* Action Buttons */}
          <div className="flex gap-4 pt-6">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 rounded-xl hover:from-gray-200 hover:to-gray-300 font-semibold transition-all transform hover:scale-105"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-red-600 to-orange-600 text-white rounded-xl hover:from-red-700 hover:to-orange-700 font-semibold transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              <Settings size={18} />
              {loading ? 'Adjusting...' : 'Apply Adjustment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};



// AddReadingForm Component
const AddReadingForm = ({ batch, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    temperature: '',
    humidity: '',
    sugar_content: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await ProductionAPI.addReading(batch.id, {
        temperature: parseFloat(formData.temperature),
        humidity: parseFloat(formData.humidity),
        sugar_content: formData.sugar_content ? parseFloat(formData.sugar_content) : null
      });

      onSave();
      setFormData({ temperature: '', humidity: '', sugar_content: '' });
    } catch (error) {
      console.error('Error creating reading:', error);
      const errorMessage = error.message || 'Failed to create reading';
      alert('Failed to create reading: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-white to-blue-50/30 rounded-3xl shadow-2xl border border-white/50 w-full max-w-lg backdrop-blur-sm">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6 rounded-t-3xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Beaker className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Record New Reading</h3>
                <p className="text-blue-100 text-sm">Batch #{batch.id}</p>
              </div>
            </div>
            <button 
              onClick={onCancel} 
              className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center hover:bg-white/30 transition-colors"
            >
              <X size={18} className="text-white" />
            </button>
          </div>
        </div>
        
        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {/* Temperature */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-800">
              <Thermometer size={16} className="text-red-500" />
              Temperature (°C) *
            </label>
            <input
              type="number"
              step="0.1"
              name="temperature"
              value={formData.temperature}
              onChange={handleChange}
              placeholder="Enter temperature"
              className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-red-100 focus:border-red-500 hover:border-gray-300"
              required
            />
          </div>
          
          {/* Humidity */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-800">
              <Droplets size={16} className="text-blue-500" />
              Humidity (%) *
            </label>
            <input
              type="number"
              step="0.1"
              name="humidity"
              value={formData.humidity}
              onChange={handleChange}
              placeholder="Enter humidity percentage"
              className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 hover:border-gray-300"
              required
            />
          </div>
          
          {/* Sugar Content */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-800">
              <Beaker size={16} className="text-purple-500" />
              Sugar Content (°Bx)
              <span className="text-xs text-gray-500 font-normal">(Optional)</span>
            </label>
            <input
              type="number"
              step="0.1"
              name="sugar_content"
              value={formData.sugar_content}
              onChange={handleChange}
              placeholder="Enter sugar content in Brix"
              className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300"
            />
          </div>
          
          {/* Action Buttons */}
          <div className="flex gap-4 pt-6">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 rounded-xl hover:from-gray-200 hover:to-gray-300 font-semibold transition-all transform hover:scale-105"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 font-semibold transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              <Save size={18} />
              {loading ? 'Recording...' : 'Save Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
const FermentationTab = ({ onBatchUpdate, user }) => {
  const [activeView, setActiveView] = useState('monitoring');
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [monitoringData, setMonitoringData] = useState(null);
  const [insights, setInsights] = useState(null);
  const [anomalies, setAnomalies] = useState([]);
  const [productionInsights, setProductionInsights] = useState(null);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState(30000);
  const [isAutoRefresh, setIsAutoRefresh] = useState(true);
  const [showBatchForm, setShowBatchForm] = useState(false);
  const [editingBatch, setEditingBatch] = useState(null);
  const [harvests, setHarvests] = useState([]);
  const [showAddReading, setShowAddReading] = useState(false);
  const [selectedBatchForReading, setSelectedBatchForReading] = useState(null);
  const [showBatchDetails, setShowBatchDetails] = useState(false);
  const [selectedBatchForDetails, setSelectedBatchForDetails] = useState(null);
  const [showAdjustmentForm, setShowAdjustmentForm] = useState(false);
  const [selectedAnomalyForAdjustment, setSelectedAnomalyForAdjustment] = useState(null);
  
  const [selectedVineyard, setSelectedVineyard] = useState(null);
  const [filteredRawMaterials, setFilteredRawMaterials] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: 'start_date', direction: 'desc' });
  const [filterConfig, setFilterConfig] = useState({ status: 'all', search: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [selectedAnalyticsBatch, setSelectedAnalyticsBatch] = useState(null);
  const [reportFilter, setReportFilter] = useState('all');
  // Helper function to determine target status based on progress
  const calculateTargetStatus = (progress) => {
    if (progress >= 100) return 'CP';
    if (progress >= 75) return 'AG';
    if (progress >= 50) return 'ML';
    if (progress >= 25) return 'PR';
    return 'PR'; // Default to primary fermentation
  };

  // Function to update batch status based on progress
  const updateBatchStatus = async (batch) => {
    const targetStatus = calculateTargetStatus(batch.progress);
    
    // Only update if status needs to change
    if (batch.current_status !== targetStatus) {
      try {
        await ProductionAPI.patchBatch(batch.id, {
          current_status: targetStatus
        });
        return { ...batch, current_status: targetStatus };
      } catch (error) {
        console.error('Error updating batch status:', error);
        return batch; // Return original batch if update fails
      }
    }
    return batch; // Return unchanged batch
  };

  const loadHarvests = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_BASE_URL}/production/harvests/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch harvests');
      const data = await response.json();
      setHarvests(data.results || data);
    } catch (error) {
      console.error('Error loading harvests:', error);
    }
  };

const fetchRawMaterialsForVineyard = async (vineyardId) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(
        `${API_BASE_URL}/production/fermentation-batches/get_raw_materials_for_vineyard/?vineyard_id=${vineyardId}`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        setFilteredRawMaterials(data);
      } else {
        console.error('Failed to fetch raw materials for vineyard');
        setFilteredRawMaterials([]);
      }
    } catch (error) {
      console.error('Error fetching raw materials:', error);
      setFilteredRawMaterials([]);
    }
  };

    const sortBatches = (batches, { key, direction }) => {
    return [...batches].sort((a, b) => {
      if (a[key] < b[key]) return direction === 'asc' ? -1 : 1;
      if (a[key] > b[key]) return direction === 'asc' ? 1 : -1;
      return 0;
    });
  };
    const filterBatches = (batches, { status, search }) => {
    return batches.filter(batch => {
      const matchesStatus = status === 'all' || batch.current_status === status;
      const matchesSearch = !search || 
        batch.id.toString().includes(search) ||
        (batch.harvest && batch.harvest.vineyard && 
         batch.harvest.vineyard.name.toLowerCase().includes(search.toLowerCase()));
      
      return matchesStatus && matchesSearch;
    });
  };
 const handleVineyardChange = (vineyard) => {
    setSelectedVineyard(vineyard);
    if (vineyard) {
      fetchRawMaterialsForVineyard(vineyard.id);
    } else {
      setFilteredRawMaterials([]);
    }
  };
  // Handle sort
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Handle filter change
  const handleFilterChange = (key, value) => {
    setFilterConfig(prev => ({ ...prev, [key]: value }));
  };

  // Handle batch deletion
  const handleDeleteBatch = async (batchId) => {
    try {
      await ProductionAPI.deleteBatch(batchId);
      setBatches(prev => prev.filter(b => b.id !== batchId));
      setDeleteConfirm(null);
      
      // Show success message
      alert('Batch deleted successfully!');
      
      // If we deleted the selected batch, clear selection
      if (selectedBatch && selectedBatch.id === batchId) {
        setSelectedBatch(null);
      }
      
      // Auto refresh parent component
      if (onBatchUpdate) {
        onBatchUpdate();
      }
    } catch (error) {
      console.error('Error deleting batch:', error);
      alert('Failed to delete batch: ' + error.message);
    }
  };
  useEffect(() => {
    loadBatches();
    loadAnomalies();
    loadProductionInsights();
    loadRawMaterials();
    loadHarvests();
  }, []);

  const handleCreateBatch = () => {
    setEditingBatch(null);
    setShowBatchForm(true);
  };

  const handleEditBatch = (batch) => {
    setEditingBatch(batch);
    setShowBatchForm(true);
  };

  const handleSaveBatch = async (formData) => {
    try {
      // Validate required fields
      if (!formData.harvest) {
        throw new Error('Please select a harvest source');
      }
      if (!formData.grapes_used_kg || parseFloat(formData.grapes_used_kg) <= 0) {
        throw new Error('Please enter a valid grapes quantity');
      }
      if (!formData.target_temperature || parseFloat(formData.target_temperature) <= 0) {
        throw new Error('Please enter a valid target temperature');
      }
      if (!formData.target_humidity || parseFloat(formData.target_humidity) <= 0) {
        throw new Error('Please enter a valid target humidity');
      }

      // Prepare batch data with proper validation
      const batchData = {
        harvest: parseInt(formData.harvest),
        grapes_used_kg: parseFloat(formData.grapes_used_kg),
        volume_liters: parseInt(formData.volume_liters),
        target_temperature: parseFloat(formData.target_temperature),
        target_humidity: parseFloat(formData.target_humidity),
        current_status: formData.current_status || 'PR',
        start_date: formData.start_date || new Date().toISOString(),
        expected_completion_date: formData.expected_completion_date || null,
        wine_type: formData.wine_type || 'red',
        grape_variety: formData.grape_variety || ''
      };

      // Add raw material if selected
      if (formData.raw_material) {
        batchData.raw_material_id = parseInt(formData.raw_material);
      }

      if (editingBatch) {
        // Update existing batch
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${API_BASE_URL}/production/fermentation-batches/${editingBatch.id}/`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(batchData)
        });
        
        if (!response.ok) {
          let errorMessage = 'Failed to update batch';
          try {
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
              const errorData = await response.json();
              if (errorData.error) {
                errorMessage = errorData.error;
              } else if (errorData.details) {
                errorMessage = Object.values(errorData.details).flat().join(', ');
              } else if (errorData.detail) {
                errorMessage = errorData.detail;
              }
            } else {
              const text = await response.text();
              errorMessage = `Server error: ${response.status} - ${text.substring(0, 100)}`;
            }
          } catch (e) {
            errorMessage = `Server error: ${response.status} ${response.statusText}`;
          }
          throw new Error(errorMessage);
        }
      } else {
        // Create new batch
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${API_BASE_URL}/production/fermentation-batches/`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(batchData)
        });
        
        if (!response.ok) {
          let errorMessage = 'Failed to create batch';
          try {
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
              const errorData = await response.json();
              if (errorData.error) {
                errorMessage = errorData.error;
              } else if (errorData.details) {
                errorMessage = Object.values(errorData.details).flat().join(', ');
              } else if (errorData.detail) {
                errorMessage = errorData.detail;
              }
            } else {
              const text = await response.text();
              errorMessage = `Server error: ${response.status} - ${text.substring(0, 100)}`;
            }
          } catch (e) {
            errorMessage = `Server error: ${response.status} ${response.statusText}`;
          }
          throw new Error(errorMessage);
        }
      }

      setShowBatchForm(false);
      setEditingBatch(null);
      loadBatches();
      
      // Show success message
      alert(editingBatch ? 'Batch updated successfully!' : 'Batch created successfully!');
      
      // Trigger parent update if available
      if (onBatchUpdate) {
        onBatchUpdate();
      }
    } catch (error) {
      console.error('Error saving batch:', error);
      throw error;
    }
  };

    const processedBatches = React.useMemo(() => {
    let result = batches;
    
    // Apply filtering
    result = filterBatches(result, filterConfig);
    
    // Apply sorting
    result = sortBatches(result, sortConfig);
    
    return result;
  }, [batches, filterConfig, sortConfig]);
  
  const handleCancelBatch = () => {
    setShowBatchForm(false);
    setEditingBatch(null);
  };

  const handleAddReading = (batch) => {
    setSelectedBatchForReading(batch);
    setShowAddReading(true);
  };

  const handleReadingSaved = () => {
    setShowAddReading(false);
    setSelectedBatchForReading(null);
    setTimeout(() => {
      if (selectedBatch) {
        loadMonitoringData(selectedBatch.id);
      }
      loadAnomalies();
    }, 500);
  };


  
  useEffect(() => {
    if (selectedBatch && activeView === 'monitoring' && isAutoRefresh) {
      const interval = setInterval(() => {
        loadMonitoringData(selectedBatch.id);
      }, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [selectedBatch, activeView, isAutoRefresh, refreshInterval]);

  const loadBatches = async () => {
    try {
      setLoading(true);
      const response = await ProductionAPI.getBatches({ ordering: '-start_date' });
      let batches = response.results || [];
      
      // Update status for each batch based on progress
      const updatedBatches = [];
      for (const batch of batches) {
        const updatedBatch = await updateBatchStatus(batch);
        updatedBatches.push(updatedBatch);
      }
      
      setBatches(updatedBatches);
      if (updatedBatches.length > 0 && !selectedBatch) {
        setSelectedBatch(updatedBatches[0]);
        await loadMonitoringData(updatedBatches[0].id);
        await loadBatchInsights(updatedBatches[0].id);
      }
    } catch (error) {
      console.error('Error loading batches:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMonitoringData = async (batchId) => {
    try {
      const data = await ProductionAPI.getRealTimeMonitoring(batchId);
      
      // Debug log to see what data we're receiving
      console.log('Monitoring data for batch:', batchId, data);
      
      // Update batch status if needed
      if (data.batch) {
        const updatedBatch = await updateBatchStatus(data.batch);
        data.batch = updatedBatch;
        
        // Update selected batch if it's the same batch
        if (selectedBatch && selectedBatch.id === batchId) {
          setSelectedBatch(updatedBatch);
        }
      }
      
      setMonitoringData(data);
    } catch (error) {
      console.error('Error loading monitoring data:', error);
    }
  };

  const loadBatchInsights = async (batchId) => {
    try {
      const data = await ProductionAPI.getBatchInsights(batchId);
      setInsights(data);
    } catch (error) {
      console.error('Error loading batch insights:', error);
    }
  };

  const loadAnomalies = async () => {
    try {
      const data = await ProductionAPI.getRecentAnomalies();
      console.log('Anomalies data:', data);
      setAnomalies(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error loading anomalies:', error);
      setAnomalies([]);
    }
  };

  const loadProductionInsights = async () => {
    try {
      const data = await ProductionAPI.getProductionInsights();
      setProductionInsights(data);
    } catch (error) {
      console.error('Error loading production insights:', error);
    }
  };

  const loadRawMaterials = async () => {
    try {
      const response = await ProductionAPI.getRawMaterials({ material_type__name: 'Grapes' });
      setRawMaterials(response.results || []);
    } catch (error) {
      console.error('Error loading raw materials:', error);
    }
  };

  const handleBatchSelect = async (batch) => {
    setSelectedBatch(batch);
    await loadMonitoringData(batch.id);
    await loadBatchInsights(batch.id);
  };

  const sidebarItems = [
    { id: 'monitoring', label: 'Real-time Monitoring', icon: Activity, color: 'bg-blue-100 text-blue-700' },
    { id: 'progress', label: 'Progress Management', icon: BarChart3, color: 'bg-green-100 text-green-700' },
    { id: 'ai-insights', label: 'AI Insights & Anomalies', icon: Zap, color: 'bg-purple-100 text-purple-700' },
    { id: 'control', label: 'Batch Control', icon: Settings, color: 'bg-indigo-100 text-indigo-700' },
    { id: 'analytics', label: 'Analytics Report', icon: BarChart3, color: 'bg-gray-100 text-gray-700' },
  ];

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

  const renderMonitoringView = () => (
    <div className="space-y-8">
      {/* Active Batches - Improved Design */}
      <div className="bg-gradient-to-br from-white to-blue-50/30 rounded-3xl shadow-xl border border-white/50 p-8 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-2xl font-bold bg-gradient-to-r from-red-700 to-indigo-700 bg-clip-text text-transparent">
                Active Fermentation Batches
              </h3>
              <p className="text-gray-600 text-sm">Monitor and control your active fermentation processes</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                if (selectedBatch) {
                  setTimeout(() => {
                    loadBatchInsights(selectedBatch.id);
                    alert('AI Analysis completed! Check the Analytics tab for detailed insights.');
                  }, 500);
                } else {
                  alert('Please select a batch first to run AI analysis.');
                }
              }}
              className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl shadow-xl hover:from-purple-700 hover:to-pink-700 text-sm font-bold transition-all transform hover:scale-105 hover:shadow-2xl"
            >
              <Zap size={20} />
              AI Analysis
            </button>
          </div>
        </div>

        {/* Batch Selection */}
        <div className="flex items-center gap-4 mb-6 bg-white/80 rounded-2xl p-4 shadow-sm">
          <label className="text-sm font-semibold text-gray-700">Select Batch:</label>
          <select
            value={selectedBatch?.id || ''}
            onChange={(e) => {
              const batch = batches.find(b => b.id == e.target.value);
              if (batch) handleBatchSelect(batch);
            }}
            className="px-4 py-2 bg-white border-2 border-gray-200 rounded-xl font-medium text-gray-900 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 hover:border-gray-300 transition-all"
          >
            <option value="">Choose a batch...</option>
            {batches.filter(b => b.current_status !== 'CP').map(batch => (
              <option key={batch.id} value={batch.id}>
                Batch #{batch.id} - {getStatusLabel(batch.current_status)} ({batch.progress}%)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {batches
            .filter((batch) => batch.current_status !== "CP")
            .map((batch) => (
              <div
                key={batch.id}
                onClick={() => handleBatchSelect(batch)}
                className={`group relative p-6 rounded-2xl cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                  selectedBatch?.id === batch.id
                    ? "bg-gradient-to-br from-blue-50 to-indigo-100 border-2 border-blue-400 shadow-xl"
                    : "bg-gradient-to-br from-white to-gray-50 border-2 border-gray-200 hover:border-blue-300 shadow-lg hover:shadow-xl"
                }`}
              >
                {/* Decorative corner */}
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-blue-500/10 to-indigo-500/10 rounded-bl-2xl rounded-tr-2xl"></div>
                
                <div className="flex items-center justify-between mb-4 relative z-10">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-md">
                      <Beaker className="w-5 h-5 text-white" />
                    </div>
                    <h4 className="font-bold text-gray-900 text-lg">Batch #{batch.id}</h4>
                  </div>
                  <span
                    className={`px-3 py-1.5 rounded-full text-xs font-bold text-white shadow-sm ${getStatusColor(
                      batch.current_status
                    )}`}
                  >
                    {getStatusLabel(batch.current_status)}
                  </span>
                </div>
                
                <div className="space-y-3 mb-4 relative z-10">
                  <div className="flex items-center justify-between bg-white/70 p-3 rounded-lg">
                    <span className="text-gray-600 text-sm flex items-center gap-2">
                      <Calendar size={14} />
                      Started
                    </span>
                    <span className="font-semibold text-gray-900">{new Date(batch.start_date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center justify-between bg-white/70 p-3 rounded-lg">
                    <span className="text-gray-600 text-sm flex items-center gap-2">
                      <Thermometer size={14} />
                      Target Temp
                    </span>
                    <span className="font-semibold text-gray-900">{batch.target_temperature}°C</span>
                  </div>
                  <div className="bg-white/70 p-3 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-600 text-sm flex items-center gap-2">
                        <TrendingUp size={14} />
                        Progress
                      </span>
                      <span className="font-semibold text-gray-900">{batch.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="h-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500"
                        style={{ width: `${batch.progress || 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddReading(batch);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all font-semibold shadow-md hover:shadow-lg transform hover:scale-105 relative z-10"
                >
                  <Plus size={16} />
                  Add Reading
                </button>
              </div>
            ))}
        </div>
      </div>



      {/* Real-time Dashboard */}
      {selectedBatch && monitoringData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Current Readings - Improved Design */}
          <div className="bg-gradient-to-br from-white to-indigo-50/30 rounded-3xl shadow-xl border border-white/50 p-8 backdrop-blur-sm">
            <div className="flex items-center space-x-4 mb-8">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Gauge className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-2xl font-bold bg-gradient-to-r from-indigo-700 to-purple-700 bg-clip-text text-transparent">
                  Live Readings
                </h3>
                <p className="text-gray-600 text-sm">Real-time fermentation metrics</p>
              </div>
            </div>
            
            <div className="space-y-6">
              {/* Temperature */}
              <div className="bg-gradient-to-br from-red-50 to-orange-50 p-6 rounded-2xl border border-red-100 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center shadow-md">
                      <Thermometer className="text-white" size={20} />
                    </div>
                    <div>
                      <span className="text-gray-800 font-semibold text-lg">Temperature</span>
                      <p className="text-xs text-gray-600">Target: {monitoringData.batch.target_temperature}°C</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-bold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent">
                      {monitoringData.current_reading?.temperature || "--"}°C
                    </span>
                    <div className="flex items-center justify-end mt-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
                      <span className="text-xs text-green-600 font-semibold">Live</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Humidity */}
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-6 rounded-2xl border border-blue-100 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-md">
                      <Droplets className="text-white" size={20} />
                    </div>
                    <div>
                      <span className="text-gray-800 font-semibold text-lg">Humidity</span>
                      <p className="text-xs text-gray-600">Target: {monitoringData.batch.target_humidity}%</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                      {monitoringData.current_reading?.humidity || "--"}%
                    </span>
                    <div className="flex items-center justify-end mt-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
                      <span className="text-xs text-green-600 font-semibold">Live</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sugar */}
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-2xl border border-purple-100 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-md">
                      <Beaker className="text-white" size={20} />
                    </div>
                    <div>
                      <span className="text-gray-800 font-semibold text-lg">Sugar Content</span>
                      <p className="text-xs text-gray-600">Brix measurement</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                      {monitoringData.current_reading?.sugar_content || "--"}°Bx
                    </span>
                    <div className="flex items-center justify-end mt-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
                      <span className="text-xs text-green-600 font-semibold">Live</span>
                    </div>
                  </div>
                </div>
              </div>

              {monitoringData.current_reading?.timestamp && (
                <div className="bg-gradient-to-r from-gray-50 to-slate-50 p-4 rounded-xl border border-gray-100">
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                    <Clock className="text-gray-500" size={16} />
                    <span className="font-medium">Last updated:</span>
                    <span className="font-semibold text-gray-800">
                      {formatTimestamp(monitoringData.current_reading.timestamp)}
                    </span>
                  </div>
                </div>
              )}
              
              <button
                onClick={() => handleAddReading(selectedBatch)}
                className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl hover:from-indigo-700 hover:to-purple-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                <Plus size={20} />
                Record New Reading
              </button>
            </div>
          </div>

          {/* Charts */}
          <div className="lg:col-span-2 space-y-8">

            {/* Individual Metric Charts */}
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Temperature Trend */}
              <div className="bg-white rounded-2xl shadow-md border p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Thermometer className="text-red-500 mr-2" size={18} />
                  Temperature Trend
                </h4>
                {monitoringData.chart_data && monitoringData.chart_data.timestamps && monitoringData.chart_data.timestamps.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart
                      data={monitoringData.chart_data.timestamps.map((time, index) => ({
                        time: new Date(time).toLocaleTimeString(),
                        temperature: monitoringData.chart_data.temperatures[index],
                        target: monitoringData.batch.target_temperature,
                      })).slice(-10)}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#fee2e2" />
                      <XAxis dataKey="time" stroke="#6b7280" fontSize={11} />
                      <YAxis stroke="#6b7280" fontSize={11} />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'rgba(254, 226, 226, 0.95)',
                          border: '1px solid #fca5a5',
                          borderRadius: '8px'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="temperature"
                        stroke="#ef4444"
                        strokeWidth={3}
                        dot={{ fill: '#ef4444', strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6, stroke: '#ef4444', strokeWidth: 2 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="target"
                        stroke="#94a3b8"
                        strokeDasharray="5 5"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-48 text-gray-400">
                    <Thermometer className="mb-2" size={24} />
                    <p className="text-sm">No temperature data</p>
                  </div>
                )}
              </div>

              {/* Humidity Trend */}
              <div className="bg-white rounded-2xl shadow-md border p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Droplets className="text-blue-500 mr-2" size={18} />
                  Humidity Trend
                </h4>
                {monitoringData.chart_data && monitoringData.chart_data.timestamps && monitoringData.chart_data.timestamps.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart
                      data={monitoringData.chart_data.timestamps.map((time, index) => ({
                        time: new Date(time).toLocaleTimeString(),
                        humidity: monitoringData.chart_data.humidities[index],
                        target: monitoringData.batch.target_humidity,
                      })).slice(-10)}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#dbeafe" />
                      <XAxis dataKey="time" stroke="#6b7280" fontSize={11} />
                      <YAxis stroke="#6b7280" fontSize={11} />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'rgba(219, 234, 254, 0.95)',
                          border: '1px solid #93c5fd',
                          borderRadius: '8px'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="humidity"
                        stroke="#3b82f6"
                        strokeWidth={3}
                        dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="target"
                        stroke="#94a3b8"
                        strokeDasharray="5 5"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-48 text-gray-400">
                    <Droplets className="mb-2" size={24} />
                    <p className="text-sm">No humidity data</p>
                  </div>
                )}
              </div>
              </div>
              
              {/* Sugar Content Trend - Full Width */}
              <div className="bg-white rounded-2xl shadow-md border p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Beaker className="text-purple-500 mr-2" size={18} />
                  Sugar Content Trend
                </h4>
                {monitoringData.chart_data && monitoringData.chart_data.timestamps && monitoringData.chart_data.timestamps.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart
                      data={monitoringData.chart_data.timestamps.map((time, index) => ({
                        time: new Date(time).toLocaleTimeString(),
                        sugar: monitoringData.chart_data.sugar_contents[index] || 0,
                      })).slice(-10)}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3e8ff" />
                      <XAxis dataKey="time" stroke="#6b7280" fontSize={11} />
                      <YAxis stroke="#6b7280" fontSize={11} />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'rgba(243, 232, 255, 0.95)',
                          border: '1px solid #c084fc',
                          borderRadius: '8px'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="sugar"
                        stroke="#8b5cf6"
                        strokeWidth={3}
                        dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6, stroke: '#8b5cf6', strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-72 text-gray-400">
                    <Beaker className="mb-2" size={24} />
                    <p className="text-sm">No sugar content data</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Alerts */}
      {monitoringData?.anomalies?.count > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 shadow-md">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="text-red-500" size={20} />
            <h4 className="font-semibold text-red-800 text-lg">
              {monitoringData.anomalies.count} Active Anomalies Detected
            </h4>
          </div>
          <div className="space-y-2">
            {monitoringData.anomalies.recent.slice(0, 3).map((anomaly) => (
              <div key={anomaly.id} className="text-sm text-red-700">
                <span className="font-medium">
                  {formatTimestamp(anomaly.timestamp)}
                </span>
                : Temperature {anomaly.temperature}°C, Humidity {anomaly.humidity}%
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderProgressView = () => (
    <div className="space-y-8">
      {/* Progress Overview - Enhanced Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl shadow-lg border border-white/50 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-blue-600">Total Batches</h3>
            <div className="p-2 bg-blue-100 rounded-lg">
              <Beaker className="text-blue-600" size={20} />
            </div>
          </div>
          <p className="text-3xl font-bold text-blue-800">{batches.length}</p>
          <div className="mt-2 w-full bg-blue-100 rounded-full h-1.5">
            <div 
              className="bg-blue-500 h-1.5 rounded-full" 
              style={{ width: '100%' }}
            ></div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-white to-green-50 rounded-2xl shadow-lg border border-white/50 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-green-600">Active Batches</h3>
            <div className="p-2 bg-green-100 rounded-lg">
              <Activity className="text-green-600" size={20} />
            </div>
          </div>
          <p className="text-3xl font-bold text-green-800">
            {batches.filter(b => b.current_status !== 'CP').length}
          </p>
          <div className="mt-2 w-full bg-green-100 rounded-full h-1.5">
            <div 
              className="bg-green-500 h-1.5 rounded-full" 
              style={{ 
                width: `${(batches.filter(b => b.current_status !== 'CP').length / Math.max(batches.length, 1)) * 100}%` 
              }}
            ></div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-white to-emerald-50 rounded-2xl shadow-lg border border-white/50 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-emerald-600">Completed</h3>
            <div className="p-2 bg-emerald-100 rounded-lg">
              <CheckCircle2 className="text-emerald-600" size={20} />
            </div>
          </div>
          <p className="text-3xl font-bold text-emerald-800">
            {batches.filter(b => b.current_status === 'CP').length}
          </p>
          <div className="mt-2 w-full bg-emerald-100 rounded-full h-1.5">
            <div 
              className="bg-emerald-500 h-1.5 rounded-full" 
              style={{ 
                width: `${(batches.filter(b => b.current_status === 'CP').length / Math.max(batches.length, 1)) * 100}%` 
              }}
            ></div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-white to-purple-50 rounded-2xl shadow-lg border border-white/50 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-purple-600">Avg Progress</h3>
            <div className="p-2 bg-purple-100 rounded-lg">
              <Gauge className="text-purple-600" size={20} />
            </div>
          </div>
          <p className="text-3xl font-bold text-purple-800">
            {Math.round(batches.reduce((sum, b) => sum + (b.progress || 0), 0) / batches.length || 0)}%
          </p>
          <div className="mt-2 w-full bg-purple-100 rounded-full h-1.5">
            <div 
              className="bg-purple-500 h-1.5 rounded-full" 
              style={{ 
                width: `${Math.round(batches.reduce((sum, b) => sum + (b.progress || 0), 0) / batches.length || 0)}%` 
              }}
            ></div>
          </div>
        </div>
      </div>

      {/* Batch Progress Details - Modern Design */}
      <div className="bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/50 rounded-3xl shadow-2xl border border-white/60 p-8 backdrop-blur-sm relative overflow-hidden">
        {/* Decorative Background Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-blue-100/40 to-transparent rounded-full -translate-y-32 translate-x-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-indigo-100/40 to-transparent rounded-full translate-y-24 -translate-x-24"></div>
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl">
                <BarChart3 className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-3xl font-bold bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 bg-clip-text text-transparent">
                  Batch Progress Overview
                </h3>
                <p className="text-gray-600 text-sm font-medium">Monitor fermentation stages and performance metrics</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-sm bg-gradient-to-r from-white/90 to-blue-50/90 px-4 py-2 rounded-xl text-gray-700 border border-white/50 shadow-sm backdrop-blur-sm">
                <span className="font-semibold">{batches.length}</span> <span className="text-gray-500">total batches</span>
              </div>
              <div className="text-sm bg-gradient-to-r from-green-50/90 to-emerald-50/90 px-4 py-2 rounded-xl text-green-700 border border-green-200/50 shadow-sm">
                <span className="font-semibold">{batches.filter(b => b.current_status !== 'CP').length}</span> <span className="text-green-600">active</span>
              </div>
            </div>
          </div>
          
          {batches.length === 0 ? (
            <div className="text-center py-16 bg-gradient-to-br from-blue-50/70 via-white/80 to-indigo-50/70 rounded-3xl border border-white/60 shadow-inner">
              <div className="inline-flex p-6 bg-gradient-to-br from-white/90 to-blue-50/90 rounded-3xl shadow-lg mb-6 border border-white/50">
                <Beaker className="text-blue-400" size={64} />
              </div>
              <h4 className="text-xl font-bold text-gray-700 mb-3">
                No Batches Available
              </h4>
              <p className="text-gray-500 max-w-md mx-auto leading-relaxed">
                Start your fermentation journey by creating your first batch. Track progress, monitor conditions, and optimize your wine production.
              </p>
              <button
                onClick={handleCreateBatch}
                className="mt-6 flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl shadow-lg hover:shadow-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-300 transform hover:-translate-y-0.5 mx-auto"
              >
                <Plus size={20} />
                Create First Batch
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {batches.map(batch => (
                <div 
                  key={batch.id} 
                  className="group relative bg-gradient-to-br from-white/95 via-white/90 to-blue-50/80 border border-white/60 rounded-3xl p-7 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-1 backdrop-blur-sm overflow-hidden"
                >
                  {/* Card Decorative Elements */}
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-blue-200/30 to-transparent rounded-full -translate-y-12 translate-x-12 group-hover:scale-150 transition-transform duration-700"></div>
                  <div className="absolute bottom-0 left-0 w-16 h-16 bg-gradient-to-tr from-indigo-200/30 to-transparent rounded-full translate-y-8 -translate-x-8 group-hover:scale-125 transition-transform duration-700"></div>
                  
                  <div className="relative z-10">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow duration-300">
                          <Beaker className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h4 className="text-xl font-bold text-gray-900 group-hover:text-blue-700 transition-colors duration-300">
                            Batch #{batch.id}
                          </h4>
                          <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                            <Calendar size={14} />
                            <span>Started {new Date(batch.start_date).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-4 py-2 rounded-2xl text-sm font-bold text-white shadow-lg ${getStatusColor(batch.current_status)} group-hover:shadow-xl transition-shadow duration-300`}>
                          {getStatusLabel(batch.current_status)}
                        </span>
                        <div className="text-xs text-gray-500 bg-white/70 px-2 py-1 rounded-lg">
                          {batch.wine_type || 'Red'} Wine
                        </div>
                      </div>
                    </div>
                    
                    {/* Progress Section */}
                    <div className="mb-6 bg-gradient-to-r from-white/80 to-blue-50/80 rounded-2xl p-5 border border-white/50">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <TrendingUp size={18} className="text-blue-600" />
                          <span className="font-semibold text-gray-800">Fermentation Progress</span>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                            {batch.progress || 0}%
                          </div>
                          <div className="text-xs text-gray-500">Complete</div>
                        </div>
                      </div>
                      <div className="relative">
                        <div className="w-full bg-gradient-to-r from-gray-200 to-gray-300 rounded-full h-3 shadow-inner">
                          <div 
                            className="bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 h-3 rounded-full transition-all duration-1000 shadow-sm relative overflow-hidden"
                            style={{ width: `${batch.progress || 0}%` }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
                          </div>
                        </div>
                        <div className="flex justify-between text-xs text-gray-500 mt-2">
                          <span>Start</span>
                          <span>25%</span>
                          <span>50%</span>
                          <span>75%</span>
                          <span>Complete</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Metrics Grid */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="bg-gradient-to-br from-red-50/80 to-orange-50/80 p-4 rounded-2xl border border-red-100/50">
                        <div className="flex items-center gap-2 mb-2">
                          <Thermometer size={16} className="text-red-500" />
                          <span className="text-sm font-medium text-red-700">Target Temp</span>
                        </div>
                        <div className="text-lg font-bold text-red-800">{batch.target_temperature}°C</div>
                      </div>
                      <div className="bg-gradient-to-br from-blue-50/80 to-cyan-50/80 p-4 rounded-2xl border border-blue-100/50">
                        <div className="flex items-center gap-2 mb-2">
                          <Droplets size={16} className="text-blue-500" />
                          <span className="text-sm font-medium text-blue-700">Target Humidity</span>
                        </div>
                        <div className="text-lg font-bold text-blue-800">{batch.target_humidity}%</div>
                      </div>
                      <div className="bg-gradient-to-br from-purple-50/80 to-pink-50/80 p-4 rounded-2xl border border-purple-100/50">
                        <div className="flex items-center gap-2 mb-2">
                          <Beaker size={16} className="text-purple-500" />
                          <span className="text-sm font-medium text-purple-700">Volume</span>
                        </div>
                        <div className="text-lg font-bold text-purple-800">{batch.volume_liters || 'N/A'}L</div>
                      </div>
                      <div className="bg-gradient-to-br from-green-50/80 to-emerald-50/80 p-4 rounded-2xl border border-green-100/50">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock size={16} className="text-green-500" />
                          <span className="text-sm font-medium text-green-700">Duration</span>
                        </div>
                        <div className="text-lg font-bold text-green-800">
                          {Math.ceil((new Date() - new Date(batch.start_date)) / (1000 * 60 * 60 * 24))} days
                        </div>
                      </div>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <button 
                        onClick={() => {
                          setSelectedBatchForDetails(batch);
                          setShowBatchDetails(true);
                        }}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-xl hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                      >
                        <Eye size={16} />
                        Details
                      </button>
                      <button 
                        onClick={() => handleAddReading(batch)}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                      >
                        <Plus size={16} />
                        Reading
                      </button>
                      <button 
                        onClick={() => setDeleteConfirm(batch.id)}
                        className="px-4 py-3 bg-gradient-to-r from-red-500 to-rose-500 text-white rounded-xl hover:from-red-600 hover:to-rose-600 transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
  const renderAnomaliesView = () => (
    <div className="space-y-6">
      {/* Anomaly Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-red-50 rounded-lg border border-red-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-red-600">Critical Anomalies</h3>
            <AlertTriangle className="text-red-500" size={20} />
          </div>
          <p className="text-2xl font-bold text-red-800">
            {anomalies.filter(a => !a.corrected).length}
          </p>
        </div>
        
        <div className="bg-yellow-50 rounded-lg border border-yellow-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-yellow-600">Total Detected</h3>
            <Eye className="text-yellow-500" size={20} />
          </div>
          <p className="text-2xl font-bold text-yellow-800">{anomalies.length}</p>
        </div>
        
        <div className="bg-green-50 rounded-lg border border-green-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-green-600">Resolved</h3>
            <CheckCircle2 className="text-green-500" size={20} />
          </div>
          <p className="text-2xl font-bold text-green-800">
            {anomalies.filter(a => a.corrected === true).length}
          </p>
        </div>
      </div>

      {/* AI Anomaly Detection Results */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">AI Anomaly Detection</h3>
          <button
            onClick={loadAnomalies}
            className="flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 text-sm font-medium transition-colors"
          >
            <Zap size={16} />
            Refresh Analysis
          </button>
        </div>
        
        <div className="space-y-4">
          {anomalies.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle2 className="mx-auto text-green-500 mb-2" size={48} />
              <p className="text-gray-600">No anomalies detected. All systems operating normally.</p>
            </div>
          ) : (
            anomalies.slice(0, 10).map(anomaly => (
              <div 
                key={anomaly.id}
                className={`border rounded-lg p-4 ${
                  anomaly.corrected 
                    ? 'border-green-200 bg-green-50' 
                    : 'border-red-200 bg-red-50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {anomaly.corrected ? (
                      <CheckCircle2 className="text-green-500" size={16} />
                    ) : (
                      <AlertTriangle className="text-red-500" size={16} />
                    )}
                    <span className="font-medium text-gray-800">
                      Batch #{anomaly.batch}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">
                    {formatTimestamp(anomaly.timestamp)}
                  </span>
                </div>
                
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Temperature:</span>
                    <span className="ml-2 font-medium">{anomaly.temperature}°C</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Humidity:</span>
                    <span className="ml-2 font-medium">{anomaly.humidity}%</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Sugar:</span>
                    <span className="ml-2 font-medium">{anomaly.sugar_content || 'N/A'}°Bx</span>
                  </div>
                </div>
                
                {!anomaly.corrected && (
                  <button
                    onClick={() => ProductionAPI.markAnomalyCorrected(anomaly.id).then(loadAnomalies)}
                    className="mt-3 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 text-sm font-medium transition-colors"
                  >
                    Mark as Corrected
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const renderAIInsightsView = () => (
    <div className="space-y-8">
      {/* Combined AI Dashboard */}
      <div className="bg-gradient-to-br from-white to-purple-50 rounded-3xl shadow-2xl border border-white/50 p-8 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-700 to-indigo-700 bg-clip-text text-transparent">
                AI Insights & Anomaly Detection
              </h3>
              <p className="text-gray-600 text-sm">Intelligent monitoring and optimization recommendations</p>
            </div>
          </div>
          <button
            onClick={() => {
              setTimeout(() => {
                loadAnomalies();
                loadProductionInsights();
              }, 500);
            }}
            className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl shadow-lg hover:shadow-xl hover:from-purple-700 hover:to-indigo-700 transition-all duration-300 transform hover:-translate-y-0.5"
          >
            <RefreshCw size={20} />
            Refresh AI Analysis
          </button>
        </div>

        {/* Anomaly Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl border border-red-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-red-600">Critical Anomalies</h3>
              <AlertTriangle className="text-red-500" size={20} />
            </div>
            <p className="text-3xl font-bold text-red-800">
              {anomalies.filter(a => !a.corrected).length}
            </p>
            <p className="text-xs text-red-600 mt-1">Requires immediate attention</p>
          </div>
          
          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-2xl border border-yellow-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-yellow-600">Total Detected</h3>
              <Eye className="text-yellow-500" size={20} />
            </div>
            <p className="text-3xl font-bold text-yellow-800">{anomalies.length}</p>
            <p className="text-xs text-yellow-600 mt-1">Last 24 hours</p>
          </div>
          
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl border border-green-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-green-600">Resolved</h3>
              <CheckCircle2 className="text-green-500" size={20} />
            </div>
            <p className="text-3xl font-bold text-green-800">
              {anomalies.filter(a => {
                if (a.corrected === true) return true;
                if (a.id && a.id.toString().includes('_anomaly_')) {
                  const batch = batches.find(b => b.id === a.batch);
                  if (batch && monitoringData && monitoringData.current_reading) {
                    if (a.type === 'temperature') {
                      return Math.abs(monitoringData.current_reading.temperature - a.target_value) <= 1;
                    } else if (a.type === 'humidity') {
                      return Math.abs(monitoringData.current_reading.humidity - a.target_value) <= 5;
                    }
                  }
                }
                return false;
              }).length}
            </p>
            <p className="text-xs text-green-600 mt-1">Successfully addressed</p>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl border border-blue-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-blue-600">Quality Score</h3>
              <BarChart3 className="text-blue-500" size={20} />
            </div>
            <p className="text-3xl font-bold text-blue-800">
              {productionInsights?.avg_predicted_quality || 0}/100
            </p>
            <p className="text-xs text-blue-600 mt-1">
              {productionInsights?.quality_improvement > 0 ? '+' : ''}
              {productionInsights?.quality_improvement || 0}% vs last period
            </p>
          </div>
        </div>

        {/* AI Status Message */}
        <div className={`p-6 rounded-2xl border-2 mb-8 ${
          anomalies.filter(a => !a.corrected).length === 0
            ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200'
            : 'bg-gradient-to-r from-red-50 to-orange-50 border-red-200'
        }`}>
          <div className="flex items-center gap-3">
            {anomalies.filter(a => !a.corrected).length === 0 ? (
              <CheckCircle2 className="text-green-600" size={24} />
            ) : (
              <AlertTriangle className="text-red-600" size={24} />
            )}
            <div>
              <h4 className={`font-semibold ${
                anomalies.filter(a => !a.corrected).length === 0 ? 'text-green-800' : 'text-red-800'
              }`}>
                {anomalies.filter(a => !a.corrected).length === 0 
                  ? 'All Systems Operating Normally' 
                  : `${anomalies.filter(a => !a.corrected).length} Active Anomalies Detected`
                }
              </h4>
              <p className={`text-sm ${
                anomalies.filter(a => !a.corrected).length === 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {anomalies.filter(a => !a.corrected).length === 0
                  ? 'No anomalies detected. All fermentation parameters are within optimal ranges.'
                  : 'Immediate attention required for optimal fermentation conditions.'
                }
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Anomaly Detection Results */}
      <div className="bg-white rounded-2xl shadow-lg border p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-600 rounded-xl flex items-center justify-center">
              <AlertTriangle className="text-white" size={20} />
            </div>
            <h3 className="text-xl font-bold text-gray-800">Recent Anomaly Detection</h3>
          </div>
          <button
            onClick={() => setTimeout(() => loadAnomalies(), 500)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-xl hover:from-red-600 hover:to-orange-600 text-sm font-semibold transition-all transform hover:scale-105"
          >
            <Zap size={16} />
            Refresh Analysis
          </button>
        </div>
        
        <div className="space-y-4">
          {anomalies.length === 0 ? (
            <div className="text-center py-12 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl border border-green-100">
              <CheckCircle2 className="mx-auto text-green-500 mb-4" size={48} />
              <h4 className="text-lg font-semibold text-green-800 mb-2">No Anomalies Detected</h4>
              <p className="text-green-600">All fermentation systems are operating within normal parameters.</p>
            </div>
          ) : (
            anomalies.slice(0, 10).map(anomaly => (
              <div 
                key={anomaly.id}
                className={`border-2 rounded-xl p-5 transition-all hover:shadow-md ${
                  anomaly.corrected 
                    ? 'border-green-200 bg-green-50' 
                    : anomaly.priority === 'critical'
                    ? 'border-red-300 bg-red-50'
                    : anomaly.priority === 'high'
                    ? 'border-orange-300 bg-orange-50'
                    : 'border-yellow-300 bg-yellow-50'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3 flex-1">
                    {anomaly.corrected ? (
                      <CheckCircle2 className="text-green-500" size={20} />
                    ) : (
                      <AlertTriangle className={`${
                        anomaly.priority === 'critical' ? 'text-red-500' :
                        anomaly.priority === 'high' ? 'text-orange-500' :
                        'text-yellow-500'
                      }`} size={20} />
                    )}
                    <div className="flex-1">
                      <span className="font-semibold text-gray-800">
                        Batch #{anomaly.batch} - {anomaly.category || 'Anomaly'}
                      </span>
                      {anomaly.type && (
                        <p className="text-xs text-gray-600 capitalize">{anomaly.type} Issue</p>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase whitespace-nowrap ${
                      anomaly.corrected ? 'bg-green-200 text-green-800' :
                      anomaly.priority === 'critical' ? 'bg-red-200 text-red-800' :
                      anomaly.priority === 'high' ? 'bg-orange-200 text-orange-800' :
                      'bg-yellow-200 text-yellow-800'
                    }`}>
                      {anomaly.corrected ? 'Resolved' : anomaly.priority || 'Active'}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500 font-medium ml-4 whitespace-nowrap">
                    {formatTimestamp(anomaly.timestamp)}
                  </span>
                </div>
                
                {/* AI Recommendation */}
                {anomaly.suggestion && (
                  <div className="mb-4 p-4 bg-white/80 rounded-lg border border-gray-200">
                    <h5 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                      <Settings size={16} />
                      AI Recommendation
                    </h5>
                    <p className="text-gray-700 mb-2">{anomaly.suggestion}</p>
                    <p className="text-sm text-gray-600 mb-2">Impact: {anomaly.impact}</p>
                    {anomaly.improvement && (
                      <p className="text-sm text-green-600 font-medium">Expected: {anomaly.improvement}</p>
                    )}
                    {anomaly.current_value && anomaly.target_value && (
                      <div className="mt-2 text-sm">
                        <span className="text-gray-600">Current: </span>
                        <span className="font-medium">{anomaly.current_value}</span>
                        <span className="text-gray-600 mx-2">→ Target: </span>
                        <span className="font-medium text-green-600">{anomaly.target_value}</span>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Traditional anomaly data */}
                {(anomaly.temperature || anomaly.humidity || anomaly.sugar_content) && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    {anomaly.temperature && (
                      <div className="bg-white/80 p-3 rounded-lg">
                        <span className="text-gray-600 text-sm flex items-center gap-1">
                          <Thermometer size={14} />
                          Temperature:
                        </span>
                        <span className="ml-2 font-semibold text-gray-900">{anomaly.temperature}°C</span>
                      </div>
                    )}
                    {anomaly.humidity && (
                      <div className="bg-white/80 p-3 rounded-lg">
                        <span className="text-gray-600 text-sm flex items-center gap-1">
                          <Droplets size={14} />
                          Humidity:
                        </span>
                        <span className="ml-2 font-semibold text-gray-900">{anomaly.humidity}%</span>
                      </div>
                    )}
                    {anomaly.sugar_content && (
                      <div className="bg-white/80 p-3 rounded-lg">
                        <span className="text-gray-600 text-sm flex items-center gap-1">
                          <Beaker size={14} />
                          Sugar:
                        </span>
                        <span className="ml-2 font-semibold text-gray-900">{anomaly.sugar_content}°Bx</span>
                      </div>
                    )}
                  </div>
                )}
                
                <div className="flex gap-3">
                  {/* Adjust Button for AI Anomalies */}
                  {!anomaly.corrected && (anomaly.type === 'temperature' || anomaly.type === 'humidity') && (
                    <button
                      onClick={() => {
                        setSelectedAnomalyForAdjustment(anomaly);
                        setShowAdjustmentForm(true);
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-semibold transition-all transform hover:scale-105"
                    >
                      <Settings size={16} />
                      Adjust {anomaly.type}
                    </button>
                  )}
                  
                  {/* Mark Corrected for Regular Anomalies */}
                  {!anomaly.corrected && anomaly.id && !anomaly.id.toString().includes('_anomaly_') && (
                    <button
                      onClick={() => ProductionAPI.markAnomalyCorrected(anomaly.id).then(() => setTimeout(() => loadAnomalies(), 500))}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-semibold transition-all transform hover:scale-105"
                    >
                      <CheckCircle2 size={16} />
                      Mark as Corrected
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* AI Optimization Suggestions */}
      {productionInsights?.optimization_suggestions?.length > 0 && (
        <div className="bg-white rounded-2xl shadow-lg border p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <Settings className="text-white" size={20} />
            </div>
            <h3 className="text-xl font-bold text-gray-800">AI Optimization Recommendations</h3>
          </div>
          
          <div className="space-y-4">
            {productionInsights.optimization_suggestions.map((suggestion, index) => (
              <div 
                key={index}
                className={`border-l-4 pl-6 py-4 rounded-r-xl ${
                  suggestion.priority === 'critical' 
                    ? 'border-red-500 bg-red-50' 
                    : suggestion.priority === 'high'
                    ? 'border-orange-500 bg-orange-50'
                    : suggestion.priority === 'medium'
                    ? 'border-yellow-500 bg-yellow-50'
                    : 'border-blue-500 bg-blue-50'
                }`}
              >
                <div className="flex items-start mb-3 gap-6">
                  <h4 className="font-semibold text-gray-800 flex-1">
                    {suggestion.batch_id ? `Batch #${suggestion.batch_id} - ` : ''}
                    {suggestion.category || suggestion.type?.toUpperCase()}
                  </h4>
                  <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase whitespace-nowrap ${
                    suggestion.priority === 'critical'
                      ? 'bg-red-200 text-red-800'
                      : suggestion.priority === 'high'
                      ? 'bg-orange-200 text-orange-800'
                      : suggestion.priority === 'medium'
                      ? 'bg-yellow-200 text-yellow-800'
                      : 'bg-blue-200 text-blue-800'
                  }`}>
                    {suggestion.priority}
                  </span>
                </div>
                <p className="text-gray-700 mb-2 font-medium">{suggestion.suggestion}</p>
                <p className="text-sm text-gray-600 mb-2">Impact: {suggestion.impact}</p>
                {suggestion.improvement && (
                  <p className="text-sm text-green-600 font-medium">Expected improvement: {suggestion.improvement}</p>
                )}
                {suggestion.current_value && suggestion.target_value && (
                  <div className="mt-3 text-sm">
                    <span className="text-gray-600">Current: </span>
                    <span className="font-medium">{suggestion.current_value}</span>
                    <span className="text-gray-600 mx-2">→ Target: </span>
                    <span className="font-medium text-green-600">{suggestion.target_value}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Batch-Specific Insights */}
      {selectedBatch && insights && (
        <div className="bg-white rounded-2xl shadow-lg border p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <BarChart3 className="text-white" size={20} />
            </div>
            <h3 className="text-xl font-bold text-gray-800">
              Detailed Analysis - Batch #{selectedBatch.id}
            </h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
              <h4 className="font-semibold text-blue-800 mb-3 flex items-center gap-2">
                <Thermometer size={18} />
                Temperature Stability
              </h4>
              <div className="text-3xl font-bold text-blue-600 mb-2">
                {insights.temperature_stability}%
              </div>
              <p className="text-sm text-blue-700">Optimal range maintenance</p>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
              <h4 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                <Droplets size={18} />
                Humidity Stability
              </h4>
              <div className="text-3xl font-bold text-green-600 mb-2">
                {insights.humidity_stability}%
              </div>
              <p className="text-sm text-green-700">Environmental control efficiency</p>
            </div>
            
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
              <h4 className="font-semibold text-purple-800 mb-3 flex items-center gap-2">
                <TrendingUp size={18} />
                Overall Progress
              </h4>
              <div className="text-3xl font-bold text-purple-600 mb-2">
                {insights.progress}%
              </div>
              <p className="text-sm text-purple-700">Fermentation completion</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderControlView = () => (
    <div className="space-y-8">
      {/* Batch Control Panel - Clean Professional Design */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gray-50 border-b border-gray-200 px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gray-800 rounded-xl flex items-center justify-center">
                <Settings className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">
                  Batch Control Center
                </h3>
                <p className="text-gray-600 text-sm">Manage and monitor fermentation batch operations</p>
              </div>
            </div>
            <button
              onClick={handleCreateBatch}
              className="flex items-center gap-2 px-6 py-3 bg-gray-800 text-white rounded-xl hover:bg-gray-900 transition-all duration-200 font-medium shadow-sm"
            >
              <Plus size={20} />
              Create New Batch
            </button>
          </div>
        </div>

        <div className="p-8">
          {selectedBatch ? (
            <div className="space-y-8">
              {/* Selected Batch Overview */}
              <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h4 className="text-xl font-bold text-gray-900">
                      Batch #{selectedBatch.id}
                    </h4>
                    <p className="text-gray-600 text-sm mt-1">
                      {selectedBatch.wine_type || 'Red'} Wine • Started {new Date(selectedBatch.start_date).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-4 py-2 rounded-lg text-sm font-semibold text-white ${getStatusColor(
                      selectedBatch.current_status
                    )}`}
                  >
                    {getStatusLabel(selectedBatch.current_status)}
                  </span>
                </div>

                {/* Batch Metrics Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Beaker size={16} className="text-gray-600" />
                      <span className="text-sm font-medium text-gray-600">Volume</span>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{selectedBatch.volume_liters || 'N/A'}L</p>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Thermometer size={16} className="text-gray-600" />
                      <span className="text-sm font-medium text-gray-600">Target Temp</span>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{selectedBatch.target_temperature}°C</p>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Droplets size={16} className="text-gray-600" />
                      <span className="text-sm font-medium text-gray-600">Target Humidity</span>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{selectedBatch.target_humidity}%</p>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp size={16} className="text-gray-600" />
                      <span className="text-sm font-medium text-gray-600">Progress</span>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{selectedBatch.progress || 0}%</p>
                    <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
                      <div
                        className="h-1.5 rounded-full bg-gray-800 transition-all duration-500"
                        style={{ width: `${selectedBatch.progress || 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* System Status */}
              {monitoringData && (
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center">
                        <Zap className="text-white" size={20} />
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900">Automated Control System</h4>
                        <p className="text-sm text-gray-600">Real-time environmental monitoring and adjustment</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-sm font-medium text-green-700">Active</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Thermometer size={18} className="text-gray-600" />
                          <span className="font-medium text-gray-900">Temperature Control</span>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          Math.abs((monitoringData.current_reading?.temperature || selectedBatch.target_temperature) - selectedBatch.target_temperature) <= 0.5 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {Math.abs((monitoringData.current_reading?.temperature || selectedBatch.target_temperature) - selectedBatch.target_temperature) <= 0.5 ? 'Optimal' : 'Adjusting'}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-gray-900">
                          {monitoringData.current_reading?.temperature || 'N/A'}°C
                        </span>
                        <span className="text-sm text-gray-500">/ {selectedBatch.target_temperature}°C target</span>
                      </div>
                    </div>
                    
                    <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Droplets size={18} className="text-gray-600" />
                          <span className="font-medium text-gray-900">Humidity Control</span>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          Math.abs((monitoringData.current_reading?.humidity || selectedBatch.target_humidity) - selectedBatch.target_humidity) <= 2 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {Math.abs((monitoringData.current_reading?.humidity || selectedBatch.target_humidity) - selectedBatch.target_humidity) <= 2 ? 'Optimal' : 'Adjusting'}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-gray-900">
                          {monitoringData.current_reading?.humidity || 'N/A'}%
                        </span>
                        <span className="text-sm text-gray-500">/ {selectedBatch.target_humidity}% target</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Control Actions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <button 
                  onClick={() => handleAddReading(selectedBatch)}
                  className="group bg-white border-2 border-gray-200 rounded-xl p-6 hover:border-gray-800 hover:shadow-lg transition-all duration-200"
                >
                  <div className="flex flex-col items-center text-center space-y-4">
                    <div className="w-12 h-12 bg-gray-100 group-hover:bg-gray-800 rounded-xl flex items-center justify-center transition-colors duration-200">
                      <Plus size={24} className="text-gray-600 group-hover:text-white" />
                    </div>
                    <div>
                      <h5 className="font-semibold text-gray-900 mb-1">Add Reading</h5>
                      <p className="text-sm text-gray-600">Record new measurements manually</p>
                    </div>
                  </div>
                </button>
                
                <button 
                  onClick={() => setActiveView('analytics')}
                  className="group bg-white border-2 border-gray-200 rounded-xl p-6 hover:border-gray-800 hover:shadow-lg transition-all duration-200"
                >
                  <div className="flex flex-col items-center text-center space-y-4">
                    <div className="w-12 h-12 bg-gray-100 group-hover:bg-gray-800 rounded-xl flex items-center justify-center transition-colors duration-200">
                      <BarChart3 size={24} className="text-gray-600 group-hover:text-white" />
                    </div>
                    <div>
                      <h5 className="font-semibold text-gray-900 mb-1">Analytics Report</h5>
                      <p className="text-sm text-gray-600">View detailed performance metrics</p>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Beaker className="text-gray-400" size={32} />
              </div>
              <h4 className="text-lg font-semibold text-gray-900 mb-2">
                No Batch Selected
              </h4>
              <p className="text-gray-600 max-w-md mx-auto">
                Select a batch from the monitoring view or create a new batch to access control options
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Inventory Management */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
        <div className="bg-gray-50 border-b border-gray-200 px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gray-800 rounded-xl flex items-center justify-center">
                <Beaker className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">Raw Materials Inventory</h3>
                <p className="text-gray-600 text-sm">Current stock levels and material information</p>
              </div>
            </div>
            <div className="bg-white px-4 py-2 rounded-lg border border-gray-200">
              <span className="text-sm font-medium text-gray-900">{rawMaterials.length}</span>
              <span className="text-sm text-gray-600 ml-1">materials</span>
            </div>
          </div>
        </div>

        <div className="p-8">
          {rawMaterials.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Beaker className="text-gray-400" size={32} />
              </div>
              <h4 className="text-lg font-semibold text-gray-900 mb-2">
                No Materials Available
              </h4>
              <p className="text-gray-600">
                Add raw materials to your inventory to start production
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rawMaterials.slice(0, 6).map((material) => (
                <div key={material.id} className="bg-gray-50 border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow duration-200">
                  <div className="flex items-start justify-between mb-4">
                    <h4 className="font-semibold text-gray-900 text-lg">
                      {material.material_type?.name || "Unknown Material"}
                    </h4>
                    <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                      <Beaker size={16} className="text-gray-600" />
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Quantity</span>
                      <span className="font-semibold text-gray-900">{material.quantity} kg</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Supplier</span>
                      <span className="font-medium text-gray-900 text-right text-sm">{material.supplier?.name || "N/A"}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Received</span>
                      <span className="font-medium text-gray-900 text-sm">{new Date(material.received_date).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        material.quantity > 100 ? 'bg-green-500' : 
                        material.quantity > 50 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}></div>
                      <span className={`text-xs font-medium ${
                        material.quantity > 100 ? 'text-green-700' : 
                        material.quantity > 50 ? 'text-yellow-700' : 'text-red-700'
                      }`}>
                        {material.quantity > 100 ? 'In Stock' : 
                         material.quantity > 50 ? 'Low Stock' : 'Critical'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderAnalyticsView = () => {
    const generateReportData = (batch, monitoringData) => {
      const startDate = new Date(batch.start_date);
      const currentDate = new Date();
      const daysRunning = Math.max(1, Math.ceil((currentDate - startDate) / (1000 * 60 * 60 * 24)));
      
      const tempStability = monitoringData?.chart_data?.temperatures?.length > 1 ? 
        Math.max(0, 100 - (monitoringData.chart_data.temperatures.reduce((acc, temp, i) => 
          i > 0 ? acc + Math.abs(temp - monitoringData.chart_data.temperatures[i-1]) : acc, 0) / monitoringData.chart_data.temperatures.length) * 10) : 85;
      
      const humidityStability = monitoringData?.chart_data?.humidities?.length > 1 ? 
        Math.max(0, 100 - (monitoringData.chart_data.humidities.reduce((acc, hum, i) => 
          i > 0 ? acc + Math.abs(hum - monitoringData.chart_data.humidities[i-1]) : acc, 0) / monitoringData.chart_data.humidities.length) * 5) : 78;
      
      const progress = batch.progress || 0;
      const efficiency = Math.min(100, Math.round(progress * 100 / Math.max(daysRunning, 1)));
      const qualityScore = Math.round((tempStability + humidityStability + efficiency) / 3);
      
      const expectedDays = batch.current_status === 'CP' ? daysRunning : 
        batch.current_status === 'AG' ? 25 : 
        batch.current_status === 'ML' ? 20 : 15;
      
      const completionDate = new Date(startDate.getTime() + (expectedDays * 24 * 60 * 60 * 1000));
      
      return {
        daysRunning,
        tempStability: Math.round(tempStability),
        humidityStability: Math.round(humidityStability),
        efficiency,
        qualityScore,
        estimatedCompletion: completionDate.toLocaleDateString()
      };
    };

    return (
      <div className="space-y-8">
        {/* Analytics Header */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="bg-gray-50 border-b border-gray-200 px-8 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gray-800 rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">Analytics Report</h3>
                  <p className="text-gray-600 text-sm">Performance analysis and insights for fermentation batches</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  <select
                    value={reportFilter}
                    onChange={(e) => setReportFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="all">All Batches</option>
                    <option value="0">0% Complete</option>
                    <option value="25">25% Complete</option>
                    <option value="50">50% Complete</option>
                    <option value="75">75% Complete</option>
                    <option value="100">100% Complete</option>
                  </select>
                  <button 
                    onClick={() => {
                      console.log('Generate fermentation analytics report clicked', { batches, reportFilter });
                      generateFermentationAnalyticsReport(batches, user, reportFilter);
                    }}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl flex items-center space-x-2 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
                  >
                    <FileText className="w-5 h-5" />
                    <span className="font-semibold">Download Report</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          {/* Batch Selection */}
          <div className="p-8">
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">Select Batch for Analysis</label>
              <div className="flex gap-4">
                <select
                  value={selectedAnalyticsBatch?.id || ''}
                  onChange={(e) => {
                    if (e.target.value === 'all') {
                      setSelectedAnalyticsBatch({ id: 'all', name: 'All Batches' });
                    } else {
                      const batch = batches.find(b => b.id == e.target.value);
                      setSelectedAnalyticsBatch(batch);
                    }
                  }}
                  className="flex-1 px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium text-gray-900 focus:outline-none focus:ring-4 focus:ring-gray-100 focus:border-gray-800 hover:border-gray-300 transition-all"
                >
                  <option value="">Choose a batch to analyze...</option>
                  <option value="all">All Batches - Comprehensive Analytics</option>
                  {batches.map(batch => (
                    <option key={batch.id} value={batch.id}>
                      Batch #{batch.id} - {getStatusLabel(batch.current_status)} ({batch.progress || 0}% complete)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
        
        {/* Report Content */}
        {selectedAnalyticsBatch ? (
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
            <div className="mb-6">
              {selectedAnalyticsBatch.id === 'all' ? (
                <>
                  <h4 className="text-xl font-bold text-gray-900 mb-2">Comprehensive Fermentation Analytics</h4>
                  <p className="text-gray-600">Performance analysis across all fermentation batches</p>
                </>
              ) : (
                <>
                  <h4 className="text-xl font-bold text-gray-900 mb-2">Batch #{selectedAnalyticsBatch.id} Performance Analysis</h4>
                  <p className="text-gray-600">{selectedAnalyticsBatch.wine_type || 'Red'} Wine • Started {new Date(selectedAnalyticsBatch.start_date).toLocaleDateString()}</p>
                </>
              )}
            </div>
            
            {(() => {
              if (selectedAnalyticsBatch.id === 'all') {
                // All batches analytics
                const totalBatches = batches.length;
                const activeBatches = batches.filter(b => b.current_status !== 'CP').length;
                const completedBatches = batches.filter(b => b.current_status === 'CP').length;
                const avgProgress = Math.round(batches.reduce((sum, b) => sum + (b.progress || 0), 0) / totalBatches || 0);
                const totalVolume = batches.reduce((sum, b) => sum + (b.volume_liters || 0), 0);
                
                return (
                  <div className="space-y-8">
                    {/* Key Metrics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <Beaker size={16} className="text-gray-600" />
                          <span className="text-sm font-medium text-gray-600">Total Batches</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{totalBatches}</p>
                      </div>
                      
                      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <Activity size={16} className="text-gray-600" />
                          <span className="text-sm font-medium text-gray-600">Active Batches</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{activeBatches}</p>
                      </div>
                      
                      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <CheckCircle2 size={16} className="text-gray-600" />
                          <span className="text-sm font-medium text-gray-600">Completed</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{completedBatches}</p>
                      </div>
                      
                      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp size={16} className="text-gray-600" />
                          <span className="text-sm font-medium text-gray-600">Avg Progress</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{avgProgress}%</p>
                      </div>
                    </div>

                    {/* Batch Overview Table */}
                    <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                      <h4 className="text-lg font-bold text-gray-900 mb-4">Batch Overview</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-gray-300">
                              <th className="text-left py-2 font-semibold text-gray-800">Batch ID</th>
                              <th className="text-left py-2 font-semibold text-gray-800">Status</th>
                              <th className="text-left py-2 font-semibold text-gray-800">Progress</th>
                              <th className="text-left py-2 font-semibold text-gray-800">Volume</th>
                              <th className="text-left py-2 font-semibold text-gray-800">Start Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {batches.slice(0, 10).map(batch => (
                              <tr key={batch.id} className="border-b border-gray-200">
                                <td className="py-2 font-medium text-gray-900">Batch #{batch.id}</td>
                                <td className="py-2">
                                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                    batch.current_status === 'CP' ? 'bg-green-100 text-green-800' :
                                    batch.current_status === 'AG' ? 'bg-purple-100 text-purple-800' :
                                    batch.current_status === 'ML' ? 'bg-orange-100 text-orange-800' :
                                    'bg-blue-100 text-blue-800'
                                  }`}>
                                    {getStatusLabel(batch.current_status)}
                                  </span>
                                </td>
                                <td className="py-2 font-medium text-gray-900">{batch.progress || 0}%</td>
                                <td className="py-2 text-gray-600">{batch.volume_liters || 'N/A'}L</td>
                                <td className="py-2 text-gray-600">{new Date(batch.start_date).toLocaleDateString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {batches.length > 10 && (
                          <p className="text-sm text-gray-500 mt-3 text-center">
                            Showing first 10 batches. Download full report for complete data.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Summary Statistics */}
                    <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                      <h4 className="text-lg font-bold text-gray-900 mb-4">Production Summary</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h5 className="font-semibold text-gray-800 mb-3">Overall Progress</h5>
                          <div className="flex items-center gap-4">
                            <div className="flex-1">
                              <div className="w-full bg-gray-200 rounded-full h-3">
                                <div 
                                  className="h-3 rounded-full bg-gray-800 transition-all duration-500"
                                  style={{ width: `${avgProgress}%` }}
                                ></div>
                              </div>
                            </div>
                            <span className="text-2xl font-bold text-gray-900">{avgProgress}%</span>
                          </div>
                        </div>
                        
                        <div>
                          <h5 className="font-semibold text-gray-800 mb-3">Production Statistics</h5>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Total Volume:</span>
                              <span className="font-medium text-gray-900">{totalVolume.toLocaleString()}L</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Completion Rate:</span>
                              <span className="font-medium text-gray-900">{Math.round((completedBatches / totalBatches) * 100)}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Active Operations:</span>
                              <span className="font-medium text-gray-900">{activeBatches} batches</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              } else {
                // Single batch analytics
                const reportData = generateReportData(selectedAnalyticsBatch, monitoringData);
                return (
                  <div className="space-y-8">
                    {/* Key Metrics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock size={16} className="text-gray-600" />
                          <span className="text-sm font-medium text-gray-600">Days Running</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{reportData.daysRunning}</p>
                      </div>
                      
                      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <Thermometer size={16} className="text-gray-600" />
                          <span className="text-sm font-medium text-gray-600">Temp Stability</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{reportData.tempStability}%</p>
                      </div>
                      
                      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <Droplets size={16} className="text-gray-600" />
                          <span className="text-sm font-medium text-gray-600">Humidity Stability</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{reportData.humidityStability}%</p>
                      </div>
                      
                      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp size={16} className="text-gray-600" />
                          <span className="text-sm font-medium text-gray-600">Efficiency</span>
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{reportData.efficiency}%</p>
                      </div>
                    </div>

                  {/* Performance Analysis */}
                  <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                    <h4 className="text-lg font-bold text-gray-900 mb-4">Performance Analysis</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h5 className="font-semibold text-gray-800 mb-3">Quality Score</h5>
                        <div className="flex items-center gap-4">
                          <div className="flex-1">
                            <div className="w-full bg-gray-200 rounded-full h-3">
                              <div 
                                className="h-3 rounded-full bg-gray-800 transition-all duration-500"
                                style={{ width: `${reportData.qualityScore}%` }}
                              ></div>
                            </div>
                          </div>
                          <span className="text-2xl font-bold text-gray-900">{reportData.qualityScore}/100</span>
                        </div>
                      </div>
                      
                      <div>
                        <h5 className="font-semibold text-gray-800 mb-3">Batch Information</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Wine Type:</span>
                            <span className="font-medium text-gray-900">{selectedAnalyticsBatch.wine_type || 'Red'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Volume:</span>
                            <span className="font-medium text-gray-900">{selectedAnalyticsBatch.volume_liters || 'N/A'}L</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Progress:</span>
                            <span className="font-medium text-gray-900">{selectedAnalyticsBatch.progress || 0}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Est. Completion:</span>
                            <span className="font-medium text-gray-900">{reportData.estimatedCompletion}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Recommendations */}
                  <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                    <h4 className="text-lg font-bold text-gray-900 mb-4">Recommendations</h4>
                    <div className="space-y-3">
                      {reportData.tempStability < 80 && (
                        <div className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <AlertTriangle size={16} className="text-yellow-600 mt-0.5" />
                          <div>
                            <p className="font-medium text-yellow-800">Temperature Stability</p>
                            <p className="text-sm text-yellow-700">Consider improving insulation or adjusting control parameters to reduce temperature fluctuations.</p>
                          </div>
                        </div>
                      )}
                      
                      {reportData.humidityStability < 75 && (
                        <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <Droplets size={16} className="text-blue-600 mt-0.5" />
                          <div>
                            <p className="font-medium text-blue-800">Humidity Control</p>
                            <p className="text-sm text-blue-700">Humidity variations detected. Check ventilation system and moisture control equipment.</p>
                          </div>
                        </div>
                      )}
                      
                      {reportData.efficiency > 90 && (
                        <div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                          <CheckCircle2 size={16} className="text-green-600 mt-0.5" />
                          <div>
                            <p className="font-medium text-green-800">Excellent Performance</p>
                            <p className="text-sm text-green-700">Batch is performing exceptionally well. Current parameters are optimal.</p>
                          </div>
                        </div>
                      )}
                      
                      {reportData.qualityScore < 70 && (
                        <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                          <AlertTriangle size={16} className="text-red-600 mt-0.5" />
                          <div>
                            <p className="font-medium text-red-800">Quality Concerns</p>
                            <p className="text-sm text-red-700">Overall quality score is below optimal. Review environmental controls and fermentation parameters.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                    {/* Performance Analysis */}
                    <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                      <h4 className="text-lg font-bold text-gray-900 mb-4">Performance Analysis</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h5 className="font-semibold text-gray-800 mb-3">Quality Score</h5>
                          <div className="flex items-center gap-4">
                            <div className="flex-1">
                              <div className="w-full bg-gray-200 rounded-full h-3">
                                <div 
                                  className="h-3 rounded-full bg-gray-800 transition-all duration-500"
                                  style={{ width: `${reportData.qualityScore}%` }}
                                ></div>
                              </div>
                            </div>
                            <span className="text-2xl font-bold text-gray-900">{reportData.qualityScore}/100</span>
                          </div>
                        </div>
                        
                        <div>
                          <h5 className="font-semibold text-gray-800 mb-3">Batch Information</h5>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Wine Type:</span>
                              <span className="font-medium text-gray-900">{selectedAnalyticsBatch.wine_type || 'Red'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Volume:</span>
                              <span className="font-medium text-gray-900">{selectedAnalyticsBatch.volume_liters || 'N/A'}L</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Progress:</span>
                              <span className="font-medium text-gray-900">{selectedAnalyticsBatch.progress || 0}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Est. Completion:</span>
                              <span className="font-medium text-gray-900">{reportData.estimatedCompletion}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>


                  </div>
                );
              }
            })()
            }
            
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 mt-8">
              <p className="text-sm text-gray-600 text-center">Report generated on {new Date().toLocaleDateString('en-US')}</p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-16">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="text-gray-400" size={32} />
              </div>
              <h4 className="text-lg font-semibold text-gray-900 mb-2">
                Select a Batch to Analyze
              </h4>
              <p className="text-gray-600">
                Choose a fermentation batch from the dropdown above to view detailed performance analytics and insights.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderMainContent = () => {
    switch (activeView) {
      case 'monitoring':
        return renderMonitoringView();
      case 'progress':
        return renderProgressView();
      case 'ai-insights':
        return renderAIInsightsView();
      case 'control':
        return renderControlView();
      case 'analytics':
        return renderAnalyticsView();
      default:
        return renderMonitoringView();
    }
  };

return (
    <ErrorBoundary>
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Navigation Tabs */}
      <div className="bg-gradient-to-r from-white via-slate-200 to-white border-b border-red-200 sticky top-0 z-30 shadow-sm">
        <div className="px-6">
          <div className="flex space-x-1 overflow-x-auto scrollbar-hide">
            {sidebarItems.map(({ id, label, icon: Icon, color }) => (
              <button
                key={id}
                onClick={() => setActiveView(id)}
                className={`flex items-center space-x-2 px-6 py-4 border-b-3 font-semibold text-sm transition-all duration-300 whitespace-nowrap rounded-t-lg ${
                  activeView === id
                    ? `border-current text-blue-600 bg-gradient-to-t from-gray-100 via-white to-transparent shadow-sm transform -translate-y-0.5`
                    : `border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-blue-50`
                }`}
              >
                <Icon className={`w-5 h-5 ${activeView === id ? 'animate-pulse' : ''}`} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Loading fermentation data...</span>
            </div>
          ) : (
            <>
              {renderMainContent()}
              {/* Render the BatchForm when needed */}
              {showBatchForm && (
                <BatchForm
                  batch={editingBatch}
                  onSave={handleSaveBatch}
                  onCancel={handleCancelBatch}
                  harvests={harvests}
                  rawMaterials={rawMaterials}
                />
              )}
              {/* Render the AddReadingForm when needed */}
              {showAddReading && selectedBatchForReading && (
                <AddReadingForm
                  batch={selectedBatchForReading}
                  onSave={handleReadingSaved}
                  onCancel={() => setShowAddReading(false)}
                />
              )}
              
              {/* Render the AnomalyAdjustmentForm when needed */}
              {showAdjustmentForm && selectedAnomalyForAdjustment && (
                <AnomalyAdjustmentForm
                  anomaly={selectedAnomalyForAdjustment}
                  batches={batches}
                  onSave={() => {
                    setShowAdjustmentForm(false);
                    setSelectedAnomalyForAdjustment(null);
                    loadAnomalies();
                    if (selectedBatch) {
                      loadMonitoringData(selectedBatch.id);
                    }
                  }}
                  onCancel={() => {
                    setShowAdjustmentForm(false);
                    setSelectedAnomalyForAdjustment(null);
                  }}
                />
              )}
              {/* Render the BatchDetailsModal when needed */}
              {showBatchDetails && selectedBatchForDetails && (
                <BatchDetailsModal
                  batch={selectedBatchForDetails}
                  isOpen={showBatchDetails}
                  onClose={() => {
                    setShowBatchDetails(false);
                    setSelectedBatchForDetails(null);
                  }}
                />
              )}
              

              
              {/* Delete Confirmation Modal */}
              {deleteConfirm && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                  <div className="bg-white rounded-2xl shadow-2xl border w-full max-w-md">
                    <div className="p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Delete Batch</h3>
                      <p className="text-gray-600 mb-6">Are you sure you want to delete Batch #{deleteConfirm}? This action cannot be undone.</p>
                      <div className="flex gap-3">
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleDeleteBatch(deleteConfirm)}
                          className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
    </ErrorBoundary>
  );
};
export default FermentationTab;