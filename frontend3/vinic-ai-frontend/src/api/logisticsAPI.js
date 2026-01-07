// Backend API for logistics and shipment management
const API_BASE_URL = 'http://localhost:8000/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

export const LogisticsAPI = {
  // Shipment management
  async createShipment(shipmentData) {
    const response = await fetch(`${API_BASE_URL}/logistics/shipments/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(shipmentData)
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      console.error('Shipment creation failed:', errorData);
      throw new Error(`Failed to create shipment: ${JSON.stringify(errorData)}`);
    }
    return response.json();
  },

  async getShipments() {
    const response = await fetch(`${API_BASE_URL}/logistics/shipments/`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch shipments');
    return response.json();
  },

  async getShipment(shipmentId) {
    const response = await fetch(`${API_BASE_URL}/logistics/shipments/${shipmentId}/`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch shipment');
    return response.json();
  },

  async updateShipmentStatus(shipmentId, status, location = null) {
    const response = await fetch(`${API_BASE_URL}/logistics/shipments/${shipmentId}/update_status/`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, location })
    });
    if (!response.ok) throw new Error('Failed to update shipment status');
    return response.json();
  },

  async getTrackingUpdates(shipmentId) {
    const response = await fetch(`${API_BASE_URL}/logistics/shipments/${shipmentId}/tracking/`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch tracking updates');
    return response.json();
  },

  // AI-powered route optimization
  async predictETA(origin, destination, vehicleType, priority) {
    const response = await fetch(`${API_BASE_URL}/logistics/shipments/predict_eta/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ origin, destination, vehicle_type: vehicleType, priority })
    });
    if (!response.ok) throw new Error('Failed to predict ETA');
    return response.json();
  },

  async optimizeRoute(origin, destination, vehicleType, priority) {
    const response = await fetch(`${API_BASE_URL}/logistics/optimize-route/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ origin, destination, vehicle_type: vehicleType, priority })
    });
    if (!response.ok) throw new Error('Failed to optimize route');
    return response.json();
  },

  // Analytics
  async getLogisticsAnalytics() {
    const response = await fetch(`${API_BASE_URL}/logistics/shipments/analytics/`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch analytics');
    return response.json();
  },

  // Drivers management
  async getDrivers() {
    const response = await fetch(`${API_BASE_URL}/logistics/drivers/`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch drivers');
    return response.json();
  },

  // Vehicles management
  async getVehicles() {
    const response = await fetch(`${API_BASE_URL}/logistics/vehicles/`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch vehicles');
    return response.json();
  },

  // Supplier delivery monitoring
  async getSupplierDeliveries(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/logistics/supplier-deliveries/?${queryString}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch supplier deliveries');
    return response.json();
  },

  async getSupplierMonitoring() {
    const response = await fetch(`${API_BASE_URL}/logistics/supplier-deliveries/real_time_monitoring/`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch supplier monitoring data');
    return response.json();
  },

  async updateSupplierDeliveryStatus(deliveryId, status, location = null, message = null, temperature = null, humidity = null, extraData = {}) {
    const response = await fetch(`${API_BASE_URL}/logistics/supplier-deliveries/${deliveryId}/update_status/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ 
        status, 
        location: location || '', 
        message: message || `Status updated to ${status}`,
        temperature,
        humidity,
        ...extraData 
      })
    });
    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Failed to update delivery status: ${errorData}`);
    }
    return response.json();
  },

  async createSupplierDelivery(orderData) {
    const response = await fetch(`${API_BASE_URL}/logistics/supplier-deliveries/create_from_order/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(orderData)
    });
    if (!response.ok) {
      const errorData = await response.text();
      console.error('Supplier delivery creation failed:', errorData);
      throw new Error(`Failed to create supplier delivery: ${errorData}`);
    }
    return response.json();
  },

  async getSupplierDeliveryAnalytics() {
    const response = await fetch(`${API_BASE_URL}/logistics/supplier-deliveries/analytics/`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch supplier delivery analytics');
    return response.json();
  },

  async deleteSupplierDelivery(deliveryId) {
    const response = await fetch(`${API_BASE_URL}/logistics/supplier-deliveries/${deliveryId}/`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete delivery');
    return response.ok;
  }
};