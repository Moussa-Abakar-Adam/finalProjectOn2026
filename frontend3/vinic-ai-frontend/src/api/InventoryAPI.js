// src/api/inventoryAPI.js
import { API_BASE_URL } from './api';

// Debug mode flag - set to true to enable detailed logging
const DEBUG_MODE = true;

const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};
const apiCall = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  
  if (DEBUG_MODE) {
    console.group(`API Call: ${endpoint}`);
    console.log('URL:', url);
    console.log('Headers:', getAuthHeaders());
    console.log('Options:', options);
    if (options.body) {
      console.log('Request Body:', options.body);
    }
  }
  
  try {
    const response = await fetch(url, {
      headers: getAuthHeaders(),
      ...options
    });
    
    if (DEBUG_MODE) {
      console.log('Response Status:', response.status, response.statusText);
    }
    
    // Handle 204 No Content responses
    if (response.status === 204) {
      if (DEBUG_MODE) {
        console.log('Response: 204 No Content');
        console.groupEnd();
      }
      return null;
    }
    
    // Read the response text once
    const responseText = await response.text();
    
    if (DEBUG_MODE) {
      console.log('Response Text:', responseText);
    }
    
    // Try to parse as JSON
    let responseData;
    try {
      responseData = responseText ? JSON.parse(responseText) : null;
    } catch (parseError) {
      if (DEBUG_MODE) {
        console.error('Failed to parse JSON response:', parseError);
      }
      throw new Error(`Invalid JSON response from server for ${endpoint}: ${responseText}`);
    }
    
    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
        throw new Error('Authentication failed');
      }
      
      const errorMessage = responseData?.detail || 
                           responseData?.message || 
                           responseData?.error || 
                           `API request failed with status ${response.status}`;
      
      if (DEBUG_MODE) {
        console.error('API Error:', errorMessage);
        console.groupEnd();
      }
      
      throw new Error(errorMessage);
    }
    
    if (DEBUG_MODE) {
      console.groupEnd();
    }
    
    return responseData;
  } catch (error) {
    if (DEBUG_MODE) {
      console.error(`API Error (${endpoint}):`, error);
      console.groupEnd();
    }
    
    // Re-throw the error with additional context
    if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
      throw new Error(`Network error: Unable to reach the server at ${API_BASE_URL}`);
    }
    
    throw error;
  }
};
// Response normalizer to handle different API response formats
const normalizeResponse = (data) => {
  if (DEBUG_MODE) {
    console.log('Normalizing response:', data);
  }
  
  // Handle different response formats
  if (Array.isArray(data)) {
    return data; // Direct array response
  } else if (data && Array.isArray(data.results)) {
    return data.results; // Paginated response
  } else if (data && data.data && Array.isArray(data.data)) {
    return data.data; // Wrapped response
  } else if (data && typeof data === 'object') {
    // Single object response, wrap in array for consistency?
    return [data];
  }
  
  if (DEBUG_MODE) {
    console.warn('Unexpected response format:', data);
  }
  
  return []; // Fallback to empty array
};

// Raw Materials API
export const RawMaterialsAPI = {
  getRawMaterials: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const data = await apiCall(`/inventory/raw-materials/?${queryString}`);
    return normalizeResponse(data);
  },

  createRawMaterial: async (data) => {
    return await apiCall('/inventory/raw-materials/', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateRawMaterial: async (id, data) => {
    return await apiCall(`/inventory/raw-materials/${id}/`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  deleteRawMaterial: async (id) => {
    try {
      console.log(`Attempting to delete raw material with ID: ${id}`);
      const result = await apiCall(`/inventory/raw-materials/${id}/`, {
        method: 'DELETE'
      });
      console.log('Delete operation result:', result);
      // Handle both 200 (with message) and 204 (no content) responses
      return result || { success: true };
    } catch (error) {
      console.error(`Failed to delete raw material ${id}:`, error);
      // Re-throw with more context
      throw new Error(`Delete failed: ${error.message}`);
    }
  }
};

// Suppliers API
export const SuppliersAPI = {
  getSuppliers: async () => {
    const data = await apiCall('/inventory/suppliers/');
    return normalizeResponse(data);
  }
};

// Material Types API
export const MaterialTypesAPI = {
  getMaterialTypes: async () => {
    const data = await apiCall('/inventory/raw-material-types/');
    return normalizeResponse(data);
  }
};

// Debug utility to test API endpoints
export const DebugAPI = {
  testAllEndpoints: async () => {
    console.group('Testing All API Endpoints');
    
    try {
      // Test suppliers endpoint
      console.log('Testing suppliers endpoint...');
      const suppliers = await SuppliersAPI.getSuppliers();
      console.log('Suppliers response:', suppliers);
      
      // Test material types endpoint
      console.log('Testing material types endpoint...');
      const materialTypes = await MaterialTypesAPI.getMaterialTypes();
      console.log('Material types response:', materialTypes);
      
      // Test raw materials endpoint
      console.log('Testing raw materials endpoint...');
      const rawMaterials = await RawMaterialsAPI.getRawMaterials();
      console.log('Raw materials response:', rawMaterials);
      
      console.log('All API tests completed successfully');
    } catch (error) {
      console.error('API test failed:', error);
    }
    
    console.groupEnd();
  }
};

// Stock Alerts API
export const StockAlertsAPI = {
  getStockAlerts: async (resolved = false) => {
    const data = await apiCall(`/inventory/stock-alerts/?resolved=${resolved}`);
    return normalizeResponse(data);
  },

  resolveAlert: async (id) => {
    return await apiCall(`/inventory/stock-alerts/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ resolved: true })
    });
  }
};

// Dashboard API
export const DashboardAPI = {
  getDashboardData: async () => {
    return await apiCall('/inventory/dashboard/');
  },

  runDailyAnalysis: async () => {
    return await apiCall('/inventory/run-daily-analysis/', {
      method: 'POST'
    });
  }
};

// Wine Products API
export const WineProductsAPI = {
  getWineProducts: async () => {
    const data = await apiCall('/inventory/wine-products/');
    return normalizeResponse(data);
  },

  createWineProduct: async (data) => {
    return await apiCall('/inventory/wine-products/', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateWineProduct: async (id, data) => {
    return await apiCall(`/inventory/wine-products/${id}/`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  deleteWineProduct: async (id) => {
    return await apiCall(`/inventory/wine-products/${id}/`, {
      method: 'DELETE'
    });
  }
};
// Add this function to fetch harvest suppliers
export const HarvestSuppliersAPI = {
  getHarvestSuppliers: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/production/harvest-suppliers/`, {
        headers: getAuthHeaders(),
      });
      
      if (response.ok) {
        const data = await response.json();
        return Array.isArray(data) ? data : [];
      }
      console.error('Failed to fetch harvest suppliers:', response.status);
      return [];
    } catch (error) {
      console.error('Error fetching harvest suppliers:', error);
      return [];
    }
  }
};
export default {
  RawMaterialsAPI,
  SuppliersAPI,
  MaterialTypesAPI,
  StockAlertsAPI,
  DashboardAPI,
  WineProductsAPI,
  DebugAPI
};