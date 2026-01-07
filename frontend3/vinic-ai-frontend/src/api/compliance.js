import { API_BASE_URL } from './api';

export const ComplianceAPI = {
  // Dashboard Data
  getDashboardData: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/dashboard/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch compliance dashboard data');
    return await response.json();
  },

  // Compliance Checks
  getComplianceChecks: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/compliance/checks/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch compliance checks');
    return await response.json();
  },

  createComplianceCheck: async (data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/checks/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to create compliance check');
    }
    return await response.json();
  },

  // Violations
  getViolations: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/compliance/violations/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch violations');
    return await response.json();
  },

  resolveViolation: async (violationId, data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/violations/${violationId}/resolve/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to resolve violation');
    }
    return await response.json();
  },

  // Alerts
  getAlerts: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/compliance/alerts/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch alerts');
    return await response.json();
  },

  acknowledgeAlert: async (alertId) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/alerts/${alertId}/acknowledge/`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to acknowledge alert');
    }
    return await response.json();
  },

  // Requirements
  getRequirements: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/compliance/requirements/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch requirements');
    return await response.json();
  },

  // Regulatory Frameworks
  getFrameworks: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/frameworks/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch frameworks');
    return await response.json();
  },

  // Documents
  getDocuments: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/compliance/documents/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch documents');
    return await response.json();
  },

  // Compliance Logs
  getComplianceLogs: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/dashboard/logs/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch compliance logs');
    return await response.json();
  },

  // Fermentation Compliance Testing
  testFermentationCompliance: async (data) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/dashboard/test_fermentation_compliance/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to test fermentation compliance');
    }
    return await response.json();
  },

  // Live Fermentation Data
  getLiveFermentationData: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/dashboard/live_fermentation_data/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch live fermentation data');
    return await response.json();
  },

  // Active Batches for Compliance
  getActiveBatches: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/production/fermentation-batches/?status=active`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch active batches');
    return await response.json();
  },

  // Batch Compliance Summary
  getBatchComplianceSummary: async (batchId) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/dashboard/batch_compliance_summary/?batch_id=${batchId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch batch compliance summary');
    return await response.json();
  },

  // Compliance Rules
  getComplianceRules: async () => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/dashboard/compliance_rules/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch compliance rules');
    return await response.json();
  },

  // Real-time Compliance Check
  checkRealTimeCompliance: async (batchId, readingData) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/dashboard/test_fermentation_compliance/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ batch_id: batchId, ...readingData })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to check real-time compliance');
    }
    return await response.json();
  },

  // Wine Type Specific Rules
  getWineTypeRules: async (wineType) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/dashboard/compliance_rules/`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch wine type rules');
    const rules = await response.json();
    return rules[wineType] || rules.red; // Default to red wine rules
  },

  // Compliance Rates
  getComplianceRates: async (params = {}) => {
    const token = localStorage.getItem('access_token');
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_BASE_URL}/compliance/dashboard/compliance_rates/?${queryString}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch compliance rates');
    return await response.json();
  },

  // Vineyard Compliance Rate
  getVineyardComplianceRate: async (vineyardId, periodDays = 90) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/compliance/dashboard/compliance_rates/?vineyard_id=${vineyardId}&period_days=${periodDays}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!response.ok) throw new Error('Failed to fetch vineyard compliance rate');
    const data = await response.json();
    return data.vineyard_rate || 85.0;
  }
};