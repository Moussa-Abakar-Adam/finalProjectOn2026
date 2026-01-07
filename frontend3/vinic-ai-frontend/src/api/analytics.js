export const API_BASE_URL = 'http://localhost:8000/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

const apiCall = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: getAuthHeaders(),
      ...options
    });
    
    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
        throw new Error('Authentication failed');
      }
      throw new Error(`API request failed: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
};

export const AnalyticsAPI = {
  // Dashboard Analytics
  getDashboardAnalytics: (dateRange = '30d') => 
    apiCall(`/analytics/dashboard/?range=${dateRange}`),
  
  getKPIs: (category = null) => {
    const params = category ? `?category=${category}` : '';
    return apiCall(`/analytics/kpis/${params}`);
  },

  // Real-time Metrics
  getRealTimeMetrics: () => 
    apiCall('/analytics/realtime/'),

  // Financial Analytics
  getFinancialAnalytics: (startDate, endDate) => 
    apiCall(`/analytics/financial/?start=${startDate}&end=${endDate}`),

  getRevenueAnalysis: (period = 'monthly') => 
    apiCall(`/analytics/revenue/?period=${period}`),

  getProfitAnalysis: (period = 'monthly') => 
    apiCall(`/analytics/profit/?period=${period}`),

  // Production Analytics
  getProductionAnalytics: (startDate, endDate) => 
    apiCall(`/analytics/production/?start=${startDate}&end=${endDate}`),

  getProductionEfficiency: () => 
    apiCall('/analytics/production/efficiency/'),

  getQualityMetrics: () => 
    apiCall('/analytics/production/quality/'),

  // Inventory Analytics
  getInventoryAnalytics: () => 
    apiCall('/analytics/inventory/'),

  getStockTurnover: () => 
    apiCall('/analytics/inventory/turnover/'),

  getInventoryForecast: (days = 30) => 
    apiCall(`/analytics/inventory/forecast/?days=${days}`),

  // Sales Analytics
  getSalesAnalytics: (period = 'monthly') => 
    apiCall(`/analytics/sales/?period=${period}`),

  getCustomerAnalytics: () => 
    apiCall('/analytics/customers/'),

  getProductPerformance: () => 
    apiCall('/analytics/products/performance/'),

  // Report Generation
  generateReport: (reportType, options = {}) => 
    apiCall('/analytics/reports/generate/', {
      method: 'POST',
      body: JSON.stringify({ 
        report_type: reportType, 
        ...options 
      })
    }),

  getReports: (limit = 10) => 
    apiCall(`/analytics/reports/?limit=${limit}`),

  downloadReport: (reportId) => {
    const token = localStorage.getItem('access_token');
    const url = `${API_BASE_URL}/analytics/reports/${reportId}/download/`;
    
    // Create a temporary link to download the file
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', '');
    link.style.display = 'none';
    
    // Add authorization header by opening in new window
    window.open(`${url}?token=${token}`, '_blank');
  },

  // Scheduled Reports
  getScheduledReports: () => 
    apiCall('/analytics/reports/scheduled/'),

  createScheduledReport: (reportConfig) => 
    apiCall('/analytics/reports/scheduled/', {
      method: 'POST',
      body: JSON.stringify(reportConfig)
    }),

  updateScheduledReport: (reportId, reportConfig) => 
    apiCall(`/analytics/reports/scheduled/${reportId}/`, {
      method: 'PUT',
      body: JSON.stringify(reportConfig)
    }),

  deleteScheduledReport: (reportId) => 
    apiCall(`/analytics/reports/scheduled/${reportId}/`, {
      method: 'DELETE'
    }),

  // Dashboard Configuration
  getDashboardConfig: () => 
    apiCall('/analytics/dashboard/config/'),

  updateDashboardConfig: (config) => 
    apiCall('/analytics/dashboard/config/', {
      method: 'POST',
      body: JSON.stringify(config)
    }),

  // Export Data
  exportData: (dataType, format = 'csv', filters = {}) => 
    apiCall('/analytics/export/', {
      method: 'POST',
      body: JSON.stringify({
        data_type: dataType,
        format: format,
        filters: filters
      })
    }),

  // Predictive Analytics
  getPredictions: (type, horizon = 30) => 
    apiCall(`/analytics/predictions/?type=${type}&horizon=${horizon}`),

  // Alerts and Notifications
  getAnalyticsAlerts: () => 
    apiCall('/analytics/alerts/'),

  createAlert: (alertConfig) => 
    apiCall('/analytics/alerts/', {
      method: 'POST',
      body: JSON.stringify(alertConfig)
    })
};

export default AnalyticsAPI;