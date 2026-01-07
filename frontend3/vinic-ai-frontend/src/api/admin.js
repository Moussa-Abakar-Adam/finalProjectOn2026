import { API_BASE_URL } from './api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

// System Stats
export const fetchSystemStats = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/users/stats/`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Failed to fetch system stats`);
    }
    
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      console.error('Server returned non-JSON response:', await response.text());
      throw new Error('Server returned HTML instead of JSON');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error fetching system stats:', error);
    // Return fallback data
    return {
      total_users: 0,
      active_users: 0,
      pending_users: 0,
      inactive_users: 0
    };
  }
};

// Update user status (active/inactive)
export const updateUserStatus = async (userId, isActive) => {
  const response = await fetch(`${API_BASE_URL}/users/admin/update-status/${userId}/`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ is_active: isActive }),
  });
  if (!response.ok) throw new Error('Failed to update user status');
  return response.json();
};

// User Management - Use the existing users endpoint
export const fetchUsers = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const response = await fetch(`${API_BASE_URL}/users/?${queryString}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch users');
  return response.json();
};

export const createUser = async (userData) => {
  const response = await fetch(`${API_BASE_URL}/users/`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(userData),
  });
  if (!response.ok) throw new Error('Failed to create user');
  return response.json();
};

export const updateUser = async (userId, userData) => {
  const response = await fetch(`${API_BASE_URL}/users/${userId}/`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(userData),
  });
  if (!response.ok) throw new Error('Failed to update user');
  return response.json();
};

export const deleteUser = async (userId) => {
  const response = await fetch(`${API_BASE_URL}/users/${userId}/`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to delete user');
};

// Audit Logs
export const fetchAuditLogs = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const response = await fetch(`${API_BASE_URL}/admin/audit-logs/?${queryString}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch audit logs');
  return response.json();
};

// System Settings
export const fetchSystemSettings = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/settings/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch system settings');
  return response.json();
};

export const updateSystemSettings = async (settings) => {
  const response = await fetch(`${API_BASE_URL}/admin/settings/`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(settings),
  });
  if (!response.ok) throw new Error('Failed to update system settings');
  return response.json();
};

// Security
export const fetchSecurityAlerts = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/security/alerts/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch security alerts');
  return response.json();
};

export const fetchActiveSessions = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/security/sessions/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch active sessions');
  return response.json();
};

// System Monitoring
export const fetchSystemMetrics = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/monitoring/metrics/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch system metrics');
  return response.json();
};

export const fetchSystemServices = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/monitoring/services/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch system services');
  return response.json();
};

// Database Management
export const fetchDatabases = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/database/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch databases');
  return response.json();
};

export const createBackup = async (dbName) => {
  const response = await fetch(`${API_BASE_URL}/admin/database/backup/`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ database: dbName }),
  });
  if (!response.ok) throw new Error('Failed to create backup');
  return response.json();
};

export const fetchBackups = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/database/backups/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch backups');
  return response.json();
};

// Roles & Permissions
export const fetchRoles = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/roles/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch roles');
  return response.json();
};

export const createRole = async (roleData) => {
  const response = await fetch(`${API_BASE_URL}/admin/roles/`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(roleData),
  });
  if (!response.ok) throw new Error('Failed to create role');
  return response.json();
};

export const updateRole = async (roleId, roleData) => {
  const response = await fetch(`${API_BASE_URL}/admin/roles/${roleId}/`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(roleData),
  });
  if (!response.ok) throw new Error('Failed to update role');
  return response.json();
};

export const deleteRole = async (roleId) => {
  const response = await fetch(`${API_BASE_URL}/admin/roles/${roleId}/`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to delete role');
};

// Notifications
export const sendNotification = async (notificationData) => {
  const response = await fetch(`${API_BASE_URL}/admin/notifications/send/`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(notificationData),
  });
  if (!response.ok) throw new Error('Failed to send notification');
  return response.json();
};

export const fetchNotificationHistory = async () => {
  const response = await fetch(`${API_BASE_URL}/admin/notifications/history/`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch notification history');
  return response.json();
};