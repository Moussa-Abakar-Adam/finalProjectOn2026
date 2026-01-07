import { API_BASE_URL } from './api';

export const InventoryAPI = {
  // Raw Materials
  getRawMaterials: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/inventory/raw-materials/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to fetch raw materials');
    }
    return await response.json();
  },

  createRawMaterial: async (data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/raw-materials/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to create raw material');
    }
    return await response.json();
  },

  updateRawMaterial: async (id, data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/raw-materials/${id}/`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to update raw material');
    }
    return await response.json();
  },

 deleteRawMaterial: async (id) => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/raw-materials/${id}/`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      let errorMessage;
      try {
        // Try to parse JSON error response
        const errorData = await response.json();
        errorMessage = errorData.detail || errorData.message || errorData.error || `Delete failed with status ${response.status}`;
      } catch (parseError) {
        // If JSON parsing fails, use status text
        errorMessage = `Delete failed: ${response.status} ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }
    
    return true;
  } catch (error) {
    console.error('Delete raw material error:', error);
    throw error;
  }
},
  // Suppliers
  getSuppliers: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/suppliers/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to fetch suppliers');
    }
    return await response.json();
  },

  getMaterialTypes: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/raw-material-types/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to fetch material types');
    }
    return await response.json();
  },

  getSupplierDeliveries: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/supplier-deliveries/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to fetch supplier deliveries');
    }
    return await response.json();
  },

  createSupplierDelivery: async (data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/supplier-deliveries/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to create supplier delivery');
    }
    return await response.json();
  },

  updateSupplierDelivery: async (id, data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/supplier-deliveries/${id}/`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to update supplier delivery');
    }
    return await response.json();
  },

  deleteSupplierDelivery: async (id) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/supplier-deliveries/${id}/`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to delete supplier delivery');
    }
    return true;
  },

  // Distribution Routes
  getDistributionRoutes: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/distribution-routes/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to fetch distribution routes');
    }
    return await response.json();
  },

  createDistributionRoute: async (data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/distribution-routes/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to create distribution route');
    }
    return await response.json();
  },

  updateDistributionRoute: async (id, data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/distribution-routes/${id}/`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to update distribution route');
    }
    return await response.json();
  },

  deleteDistributionRoute: async (id) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/distribution-routes/${id}/`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to delete distribution route');
    }
    return true;
  },

  // Route Optimization
  optimizeRoutes: async (orders, availableVehicles) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/optimize-routes/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ orders, available_vehicles: availableVehicles })
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to optimize routes');
    }
    return await response.json();
  },

  // Order Approval with AI Prediction
  approveOrder: async (orderId) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/orders/${orderId}/approve_order/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to approve order');
    }
    return await response.json();
  },

  // Logistics Dashboard
  getLogisticsDashboard: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/logistics-dashboard/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to fetch logistics dashboard data');
    }
    return await response.json();
  },

  // Train Route Models
  trainRouteModels: async (region = 'kigali') => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/train-route-models/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ region })
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to train route models');
    }
    return await response.json();
  },

  // Predict Delivery Metrics
  predictDeliveryMetrics: async (data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/inventory/distribution-routes/predict_metrics/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to predict delivery metrics');
    }
    return await response.json();
  }
};
