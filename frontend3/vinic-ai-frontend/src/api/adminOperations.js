import { API_BASE_URL } from './api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

// User Account Management
export const fetchAllUsers = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/users/all/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch users');
  return response.json();
};

export const updateUserStatus = async (userId, status) => {
  const response = await fetch(`${API_BASE_URL}/users/admin/update-status/${userId}/`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ 
      is_active: status === 'active'
    }),
  });
  if (!response.ok) throw new Error('Failed to update user status');
  return response.json();
};

export const assignAdminPrivileges = async (userId, expiryDate) => {
  const response = await fetch(`${API_BASE_URL}/users/admin/assign-admin/${userId}/`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ expiry_date: expiryDate }),
  });
  if (!response.ok) throw new Error('Failed to assign admin privileges');
  return response.json();
};

export const revokeAdminPrivileges = async (userId) => {
  const response = await fetch(`${API_BASE_URL}/users/admin/revoke-admin/${userId}/`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({}),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to revoke admin privileges');
  }
  return response.json();
};

export const checkAdminStatus = async (userId) => {
  const response = await fetch(`${API_BASE_URL}/users/admin/check-status/${userId}/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to check admin status');
  return response.json();
};

// Permissions Management
export const fetchUserPermissions = async (userId) => {
  const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/permissions/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch user permissions');
  return response.json();
};

export const updateUserPermissions = async (userId, permissions) => {
  const response = await fetch(`${API_BASE_URL}/users/admin/update-permissions/${userId}/`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ permissions }),
  });
  if (!response.ok) throw new Error('Failed to update permissions');
  return response.json();
};

// Activity Logs
export const fetchUserActivityLogs = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const response = await fetch(`${API_BASE_URL}/admin/activity-logs/?${queryString}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch activity logs');
  return response.json();
};

// Global Dashboard Data
export const fetchGlobalDashboard = async () => {
  try {
    const [vineyards, harvests, batches] = await Promise.all([
      fetch(`${API_BASE_URL}/production/vineyards/`, { headers: getAuthHeaders() }),
      fetch(`${API_BASE_URL}/production/harvests/`, { headers: getAuthHeaders() }),
      fetch(`${API_BASE_URL}/production/fermentation-batches/`, { headers: getAuthHeaders() })
    ]);

    const vineyardData = await vineyards.json();
    const harvestData = await harvests.json();
    const batchData = await batches.json();

    // Calculate dashboard metrics from real data
    const activeVineyards = vineyardData.results?.length || vineyardData.length || 0;
    const activeTanks = batchData.results?.filter(batch => batch.current_status !== 'CP').length || 0;
    const totalHarvests = harvestData.results?.length || harvestData.length || 0;
    const totalYield = harvestData.results?.reduce((sum, harvest) => sum + (harvest.yield_kg || 0), 0) || 0;

    return {
      active_vineyards: activeVineyards,
      active_tanks: activeTanks,
      inventory_items: totalHarvests,
      monthly_revenue: Math.round(totalYield * 2.5) // Estimated revenue based on yield
    };
  } catch (error) {
    console.error('Error fetching global dashboard:', error);
    return {
      active_vineyards: 0,
      active_tanks: 0,
      inventory_items: 0,
      monthly_revenue: 0
    };
  }
};

// Harvest Schedules - Now fetches AI recommendations
export const fetchHarvestSchedules = async () => {
  try {
    // First try to get AI harvest recommendations
    const recommendationsResponse = await fetch(`${API_BASE_URL}/production/harvest-recommendations/`, {
      headers: getAuthHeaders(),
    });
    
    if (recommendationsResponse.ok) {
      const recommendations = await recommendationsResponse.json();
      return recommendations || [];
    }
    
    // Fallback to harvest schedules if recommendations fail
    const schedulesResponse = await fetch(`${API_BASE_URL}/production/harvest-schedules/`, {
      headers: getAuthHeaders(),
    });
    
    if (schedulesResponse.ok) {
      const schedules = await schedulesResponse.json();
      return schedules.results || schedules || [];
    }
    
    // Final fallback to legacy harvest data
    return fetchLegacyHarvestSchedules();
  } catch (error) {
    console.error('Error fetching harvest schedules:', error);
    return fetchLegacyHarvestSchedules();
  }
};

const fetchLegacyHarvestSchedules = async () => {
  try {
    const [harvestsResponse, vineyardsResponse] = await Promise.all([
      fetch(`${API_BASE_URL}/production/harvests/`, { headers: getAuthHeaders() }),
      fetch(`${API_BASE_URL}/production/vineyards/`, { headers: getAuthHeaders() })
    ]);

    if (!harvestsResponse.ok) throw new Error('Failed to fetch harvests');
    if (!vineyardsResponse.ok) throw new Error('Failed to fetch vineyards');

    const harvests = await harvestsResponse.json();
    const vineyards = await vineyardsResponse.json();

    const harvestsData = harvests.results || harvests || [];
    const vineyardsData = vineyards.results || vineyards || [];

    const vineyardMap = vineyardsData.reduce((map, vineyard) => {
      map[vineyard.id] = vineyard;
      return map;
    }, {});

    const enrichedHarvests = harvestsData.map(harvest => {
      const vineyard = vineyardMap[harvest.vineyard];
      return {
        ...harvest,
        vineyard_name: vineyard?.name || `Vineyard ${harvest.vineyard}`,
        grape_variety: vineyard?.grape_variety || 'Unknown Variety',
        vineyard_location: vineyard?.location || 'Unknown Location',
        vineyard_details: vineyard,
        status: new Date(harvest.harvest_date) > new Date() ? 'scheduled' : 'completed',
        expected_yield: harvest.yield_kg || (vineyard?.area_hectares ? vineyard.area_hectares * 5000 : 5000),
        scheduled_date: harvest.harvest_date
      };
    });

    return enrichedHarvests;
  } catch (error) {
    console.error('Error fetching legacy harvest schedules:', error);
    return [];
  }
};

export const fetchHarvestRecommendations = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/production/harvest-recommendations/`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch harvest recommendations');
    const data = await response.json();
    return data || [];
  } catch (error) {
    console.error('Error fetching harvest recommendations:', error);
    return [];
  }
};

export const fetchVineyards = async () => {
  const response = await fetch(`${API_BASE_URL}/production/vineyards/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch vineyards');
  return response.json();
};

// Fermentation Status
export const fetchFermentationStatus = async () => {
  const response = await fetch(`${API_BASE_URL}/production/fermentation-batches/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch fermentation status');
  return response.json();
};

// Inventory Levels
export const fetchInventoryLevels = async () => {
  try {
    const [rawMaterials, wineProducts] = await Promise.all([
      fetch(`${API_BASE_URL}/inventory/raw-materials/`, { headers: getAuthHeaders() }),
      fetch(`${API_BASE_URL}/inventory/wine-products/`, { headers: getAuthHeaders() })
    ]);

    const rawData = await rawMaterials.json();
    const wineData = await wineProducts.json();

    // Group raw materials by type
    const rawMaterialsData = rawData.results || rawData || [];
    const wineProductsData = wineData.results || wineData || [];

    const groupedRawMaterials = rawMaterialsData.reduce((acc, item) => {
      const typeName = item.material_type?.name || 'Unknown';
      acc[typeName] = (acc[typeName] || 0) + (item.quantity || 0);
      return acc;
    }, {});

    const groupedWineProducts = wineProductsData.reduce((acc, item) => {
      const wineName = item.name || 'Unknown Wine';
      acc[wineName] = (acc[wineName] || 0) + (item.quantity || 0);
      return acc;
    }, {});

    return {
      raw_materials: groupedRawMaterials,
      semi_processed: {}, // Will be populated when semi-processed products are available
      finished_wine: groupedWineProducts
    };
  } catch (error) {
    console.error('Error fetching inventory levels:', error);
    return {
      raw_materials: {},
      semi_processed: {},
      finished_wine: {}
    };
  }
};

// Supply Chain Status
export const fetchSupplyChainStatus = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/supplychain/deliveries/`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) {
      // If supply chain endpoint doesn't exist, return empty array
      return [];
    }
    return response.json();
  } catch (error) {
    console.error('Supply chain endpoint not available:', error);
    return [];
  }
};

// Sales Forecasts
export const fetchSalesForecasts = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/sales/forecasts/`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) {
      // If sales endpoint doesn't exist, return empty data
      return {
        this_month: 0,
        next_month: 0,
        quarter: 0,
        trends: []
      };
    }
    return response.json();
  } catch (error) {
    console.error('Sales forecast endpoint not available:', error);
    return {
      this_month: 0,
      next_month: 0,
      quarter: 0,
      trends: []
    };
  }
};

// Alerts & Anomalies
export const fetchSystemAlerts = async () => {
  try {
    // Try to fetch from inventory alerts first
    const response = await fetch(`${API_BASE_URL}/inventory/stock-alerts/`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) {
      return [];
    }
    const alerts = await response.json();
    
    // Transform inventory alerts to system alerts format
    const alertsData = alerts.results || alerts || [];
    return alertsData.map(alert => ({
      id: alert.id,
      title: alert.alert_type?.replace('_', ' ').toUpperCase() || 'System Alert',
      message: alert.message || 'No message available',
      severity: alert.severity || 'medium',
      timestamp: alert.created_at || new Date().toISOString()
    }));
  } catch (error) {
    console.error('System alerts endpoint not available:', error);
    return [];
  }
};

// AI Recommendations
export const fetchAIRecommendations = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/ai-recommendations/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch AI recommendations');
  return response.json();
};

export const approveAIRecommendation = async (recommendationId) => {
  const response = await fetch(`${API_BASE_URL}/admin/ai-recommendations/${recommendationId}/approve/`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to approve recommendation');
  return response.json();
};

// Reports Export
export const exportReport = async (reportType, format, filters = {}) => {
  const response = await fetch(`${API_BASE_URL}/admin/reports/export/`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ report_type: reportType, format, filters }),
  });
  if (!response.ok) throw new Error('Failed to export report');
  return response.blob();
};