import React, { createContext, useContext, useState, useEffect } from 'react';
import { API_BASE_URL } from '../api/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('access_token'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [effectiveRole, setEffectiveRole] = useState(localStorage.getItem('user_role'));

  // Function to fetch current user
  const fetchCurrentUser = async (tokenToUse) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/me/`, {
        headers: {
          'Authorization': `Bearer ${tokenToUse || token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        
        // Set effective role from localStorage or fallback to user role
        const storedRole = localStorage.getItem('user_role');
        setEffectiveRole(storedRole || userData.role);
        
        setError(null);
        return userData;
      } else if (response.status === 401) {
        logout();
        return null;
      } else {
        logout();
        throw new Error('Failed to fetch user');
      }
    } catch (error) {
      console.error('Error fetching user:', error);
      setError('Failed to fetch user data');
      logout();
      return null;
    }
  };

  useEffect(() => {
    const initializeAuth = async () => {
      if (token) {
        await fetchCurrentUser(token);
      }
      setLoading(false);
    };

    initializeAuth();
  }, [token]);

  const login = async (credentials) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/users/token/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('access_token', data.access);
        localStorage.setItem('refresh_token', data.refresh);
        
        // Store role information for dashboard routing
        if (data.role) {
          localStorage.setItem('user_role', data.role);
          setEffectiveRole(data.role);
        }
        if (data.original_role) {
          localStorage.setItem('original_role', data.original_role);
        }
        if (data.current_db_role) {
          localStorage.setItem('current_db_role', data.current_db_role);
        }
        if (data.has_admin_privileges !== undefined) {
          localStorage.setItem('has_admin_privileges', data.has_admin_privileges.toString());
        }
        if (data.is_permanent_admin !== undefined) {
          localStorage.setItem('is_permanent_admin', data.is_permanent_admin.toString());
        }
        if (data.has_any_admin_access !== undefined) {
          localStorage.setItem('has_any_admin_access', data.has_any_admin_access.toString());
        }
        
        setToken(data.access);
        
        const userData = await fetchCurrentUser(data.access);
        return { 
          success: true, 
          user: userData, 
          role: data.role,
          original_role: data.original_role,
          has_admin_privileges: data.has_admin_privileges
        };
      } else {
        const errorMsg = data.detail || 
                         (data.non_field_errors ? data.non_field_errors[0] : 'Login failed');
        return { success: false, error: errorMsg };
      }
    } catch (error) {
      return { success: false, error: 'Network error occurred' };
    } finally {
      setLoading(false);
    }
  };

  const signup = async (userData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/signup/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data = await response.json();

      if (response.ok) {
        return { success: true, message: data.detail };
      } else {
        return { success: false, error: data };
      }
    } catch (error) {
      return { success: false, error: 'Network error occurred' };
    }
  };

  // Add these functions to your AuthContext
const requestPasswordReset = async (email) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/password_reset/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      // FIX: Handle non-OK responses
      if (!response.ok) {
        const errorData = await response.json();
        const errorMsg = errorData.detail || 
                         errorData.email?.[0] || 
                         'Failed to send reset email';
        return { success: false, error: errorMsg };
      }

      return { 
        success: true, 
        message: 'Password reset instructions have been sent to your email.' 
      };
    } catch (error) {
      console.error('Password reset request error:', error);
      return { 
        success: false, 
        error: 'Network error occurred. Please check your connection.' 
      };
    }
  };

const resetPassword = async (uid, token, new_password) => {
  try {
    const response = await fetch(`${API_BASE_URL}/users/password_reset/confirm/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ uid, token, new_password }),
    });

    const data = await response.json();

    if (response.ok) {
      return { 
        success: true, 
        message: data.detail || 'Password reset successful' 
      };
    } else {
      return { 
        success: false, 
        error: data.detail || 'Password reset failed' 
      };
    }
  } catch (error) {
    return { 
      success: false, 
      error: 'Network error occurred' 
    };
  }
};

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_role');
    localStorage.removeItem('original_role');
    localStorage.removeItem('current_db_role');
    localStorage.removeItem('has_admin_privileges');
    localStorage.removeItem('is_permanent_admin');
    localStorage.removeItem('has_any_admin_access');
    setToken(null);
    setUser(null);
    setEffectiveRole(null);
  };

  const value = {
    user,
    token,
    effectiveRole,
    login,
    signup,
    logout,
    loading,
    error,
    requestPasswordReset,
    resetPassword
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};