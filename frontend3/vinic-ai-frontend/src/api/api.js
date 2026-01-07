export const API_BASE_URL = 'http://localhost:8000/api';

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

// Generic API call function
const apiCall = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: getAuthHeaders(),
      ...options
    });
    
    if (!response.ok) {
      // Handle 401 unauthorized
      if (response.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
        throw new Error('Authentication failed');
      }
      
      const errorText = await response.text();
      console.error(`API Error ${response.status} for ${endpoint}:`, errorText);
      
      // Try to parse JSON error response
      try {
        const errorData = JSON.parse(errorText);
        throw new Error(JSON.stringify(errorData));
      } catch (parseError) {
        throw new Error(errorText || `API request failed for ${endpoint}`);
      }
    }
    
    return await response.json();
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
};

// Order & Delivery API functions
export const OrderDeliveryAPI = {
  // Orders - Enhanced CRUD
  getOrders: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiCall(`/inventory/orders/?${queryString}`);
  },
  createOrder: (data) => {
    console.log('Creating order with data:', data);
    return apiCall('/inventory/orders/', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },
  updateOrder: (id, data) => apiCall(`/inventory/orders/${id}/`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  updateOrderStatus: (id, status) => apiCall(`/inventory/orders/${id}/update_status/`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  }),
  cancelOrder: (id) => apiCall(`/inventory/orders/${id}/cancel_order/`, {
    method: 'POST'
  }),
  deleteOrder: (id) => apiCall(`/inventory/orders/${id}/`, {
    method: 'DELETE'
  }),
  approveOrder: (id) => apiCall(`/inventory/orders/${id}/approve_order/`, {
    method: 'POST'
  }),

  // Supplier Deliveries
  getSupplierDeliveries: () => apiCall('/inventory/supplier-deliveries/'),
  createSupplierDelivery: (data) => apiCall('/inventory/supplier-deliveries/', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateSupplierDelivery: (id, data) => apiCall(`/inventory/supplier-deliveries/${id}/`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  deleteSupplierDelivery: (id) => apiCall(`/inventory/supplier-deliveries/${id}/`, {
    method: 'DELETE'
  }),
  getRealTimeDeliveryStatus: () => apiCall('/inventory/supplier-deliveries/real_time_status/'),

  // Distribution Routes
  getDistributionRoutes: () => apiCall('/inventory/distribution-routes/'),
  createDistributionRoute: (data) => apiCall('/inventory/distribution-routes/', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateDistributionRoute: (id, data) => apiCall(`/inventory/distribution-routes/${id}/`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  deleteDistributionRoute: (id) => apiCall(`/inventory/distribution-routes/${id}/`, {
    method: 'DELETE'
  }),

  // AI/ML Route Optimization
  optimizeRoutes: (orders, availableVehicles) => apiCall('/inventory/optimize-routes/', {
    method: 'POST',
    body: JSON.stringify({ orders, available_vehicles: availableVehicles })
  }),
  getRouteRecommendations: (data) => apiCall('/inventory/distribution-routes/get_recommendations/', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  predictDeliveryMetrics: (data) => apiCall('/inventory/distribution-routes/predict_metrics/', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  trainRouteModels: (region = 'kigali') => apiCall('/inventory/train-route-models/', {
    method: 'POST',
    body: JSON.stringify({ region })
  }),

  // Logistics Dashboard
  getLogisticsDashboard: () => apiCall('/inventory/logistics-dashboard/'),

  // Real-time WebSocket connection
  connectWebSocket: (onMessage) => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/logistics/`;
    
    const ws = new WebSocket(wsUrl);
    
    ws.onopen = () => {
      console.log('WebSocket connected for logistics');
    };
    
    ws.onmessage = (event) => {
      onMessage(JSON.parse(event.data));
    };
    
    ws.onclose = () => {
      console.log('WebSocket disconnected');
    };
    
    return ws;
  }
};