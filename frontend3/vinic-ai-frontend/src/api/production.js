const API_BASE_URL = 'http://localhost:8000/api';

export const ProductionAPI = {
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

  createBatch: async (data) => {
    const token = localStorage.getItem('access_token');
    
    try {
      const batchData = {
        target_temperature: parseFloat(data.target_temperature) || 22.0,
        target_humidity: parseFloat(data.target_humidity) || 75.0,
        grapes_used_kg: parseFloat(data.grapes_used_kg) || 100.0,
        current_status: data.current_status || 'PR',
        wine_type: data.wine_type || 'red',
        grape_variety: data.grape_variety || 'Cabernet Sauvignon',
        start_date: data.start_date || new Date().toISOString(),
        expected_completion_date: data.expected_completion_date || null
      };
      
      if (data.harvest && data.harvest !== '' && data.harvest !== null) {
        batchData.harvest = data.harvest;
      }
      
      if (data.raw_material) {
        batchData.raw_material = data.raw_material;
      }
      
      const response = await fetch(`${API_BASE_URL}/production/fermentation-batches/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(batchData)
      });
      
      if (!response.ok) {
        let errorMessage = `Failed to create batch (${response.status})`;
        
        try {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json();
            
            if (errorData.error) {
              errorMessage = errorData.error;
            } else if (errorData.detail) {
              errorMessage = errorData.detail;
            } else if (typeof errorData === 'object') {
              const fieldErrors = Object.entries(errorData)
                .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors[0] : errors}`)
                .join(', ');
              if (fieldErrors) {
                errorMessage = fieldErrors;
              }
            }
          } else {
            const textError = await response.text();
            if (textError) {
              errorMessage = textError;
            }
          }
        } catch (parseError) {
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
        }
        
        throw new Error(errorMessage);
      }
      
      return await response.json();
      
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Unable to connect to server. Please check your connection.');
      }
      throw error;
    }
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
    const response = await fetch(`${API_BASE_URL}/production/fermentation-batches/${batchId}/insights/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch batch insights');
    return await response.json();
  },

  getRecentAnomalies: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/fermentation-readings/recent_anomalies/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch anomalies');
    const data = await response.json();
    return data.results || data;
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
      const error = await response.json();
      throw new Error(error.detail || 'Failed to add reading');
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
  },

  // Vineyard CRUD operations
  getVineyards: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/production/vineyards/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch vineyards');
    return await response.json();
  },

  createVineyard: async (data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/vineyards/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to create vineyard');
    }
    return await response.json();
  },

  updateVineyard: async (id, data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/vineyards/${id}/`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to update vineyard');
    }
    return await response.json();
  },

  deleteVineyard: async (vineyardId) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/vineyards/${vineyardId}/`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to delete vineyard');
    }
    return true;
  },

  getVineyardPerformance: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/vineyard-performance/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch vineyard performance');
    return await response.json();
  },

  // Harvest CRUD operations
  getHarvests: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/production/harvests/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch harvests');
    return await response.json();
  },

  createHarvest: async (data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/harvests/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to create harvest');
    }
    return await response.json();
  },

  updateHarvest: async (id, data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/harvests/${id}/`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to update harvest');
    }
    return await response.json();
  },

  deleteHarvest: async (harvestId) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/harvests/${harvestId}/`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to delete harvest');
    }
    return true;
  },

  recordActualQuality: async (harvestId, quality) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/harvests/${harvestId}/record_actual_quality/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ quality })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to record quality');
    }
    return await response.json();
  },

  getHarvestSchedules: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/production/harvest-schedules/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch harvest schedules');
    return await response.json();
  },

  getHarvestRecommendations: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/harvest-recommendations/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch harvest recommendations');
    return await response.json();
  }
};