const API_BASE_URL = 'http://localhost:8000/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

export const RetailerAPI = {
  getDashboardData: async () => {
    const response = await fetch(`${API_BASE_URL}/retailer/dashboard/`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}: Failed to fetch dashboard data`);
    return response.json();
  },

  getWineCatalog: async () => {
    const response = await fetch(`${API_BASE_URL}/retailer/catalog/`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}: Failed to fetch wine catalog`);
    return response.json();
  },

  getOrders: async () => {
    const response = await fetch(`${API_BASE_URL}/retailer/orders/`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}: Failed to fetch orders`);
    return response.json();
  },

  createOrder: async (orderData) => {
    try {
      console.log('Sending order request to:', `${API_BASE_URL}/retailer/orders/`);
      console.log('Order data:', orderData);
      
      const response = await fetch(`${API_BASE_URL}/retailer/orders/`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(orderData),
      });
      
      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const result = await response.json();
      console.log('Order creation result:', result);
      return result;
    } catch (error) {
      console.error('Network error:', error);
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Cannot connect to server. Please check if the backend is running on http://localhost:8000');
      }
      throw error;
    }
  },

  getLogistics: async () => {
    const response = await fetch(`${API_BASE_URL}/logistics/shipments/`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch logistics data');
    return response.json();
  },

  updateOrderStatus: async (orderId, status) => {
    const response = await fetch(`${API_BASE_URL}/retailer/orders/${orderId}/update_status/`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status })
    });
    if (!response.ok) throw new Error('Failed to update order status');
    return response.json();
  }
};