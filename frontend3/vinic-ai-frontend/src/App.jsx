import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Wine } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import Login from './components/auth/Login';
import SignUp from './components/auth/SignUp';
import ResetPassword from './components/auth/ResetPassword';
import AdminDashboard from './components/dashboard/AdminDashboard';
import ProductionDashboard from './components/dashboard/ProductionDashboard';
import InventoryDashboard from './components/dashboard/InventoryDashboard';
import AnalyticsDashboard from './components/dashboard/AnalyticsDashboard';
import ViewerDashboard from './components/dashboard/ViewerDashboard';
import CustomerDashboard from './components/dashboard/CustomerDashboard';
import RetailerDashboard from './components/dashboard/RetailerDashboard';
import Unauthorized from './components/common/Unauthorized';
import ErrorBoundary from './components/common/ErrorBoundary'; 
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, effectiveRole, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Wine className="w-12 h-12 text-red-800 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const roleToCheck = effectiveRole || user.role;
  if (allowedRoles && !allowedRoles.includes(roleToCheck)) {
    return <Unauthorized />;
  }

  return children;
};

const AppContent = () => {
  const { user, effectiveRole, logout } = useAuth();
  
  // Use effective role for dashboard selection
  const roleForDashboard = effectiveRole || user?.role;
  const hasAdminAccess = localStorage.getItem('has_any_admin_access') === 'true' || 
                        localStorage.getItem('is_permanent_admin') === 'true' ||
                        user?.email === 'abakarm974@gmail.com';

  switch (roleForDashboard) {
    case 'admin':
      // Allow any user with admin access to use admin dashboard
      if (hasAdminAccess) {
        return <AdminDashboard user={user} onLogout={logout} />;
      } else {
        // Redirect users without admin access to their original role dashboard
        const originalRole = localStorage.getItem('original_role') || 'viewer';
        return getComponentForRole(originalRole, user, logout);
      }
    case 'production':
      return <ProductionDashboard user={user} onLogout={logout} />;
    case 'inventory':
      return <InventoryDashboard user={user} onLogout={logout} />;
    case 'analytics':
      return <AnalyticsDashboard user={user} onLogout={logout} />;
    case 'viewer':
      return <ViewerDashboard user={user} onLogout={logout} />;
    case 'customer':
      return <CustomerDashboard user={user} onLogout={logout} />;
    case 'retailer':
      return <RetailerDashboard user={user} onLogout={logout} />;
    default:
      return <Unauthorized />;
  }
};

// Helper function to get component for role
const getComponentForRole = (role, user, logout) => {
  switch (role) {
    case 'production':
      return <ProductionDashboard user={user} onLogout={logout} />;
    case 'inventory':
      return <InventoryDashboard user={user} onLogout={logout} />;
    case 'analytics':
      return <AnalyticsDashboard user={user} onLogout={logout} />;
    case 'viewer':
      return <ViewerDashboard user={user} onLogout={logout} />;
    case 'customer':
      return <CustomerDashboard user={user} onLogout={logout} />;
    case 'retailer':
      return <RetailerDashboard user={user} onLogout={logout} />;
    default:
      return <ViewerDashboard user={user} onLogout={logout} />;
  }
};

const App = () => {
  return (
    <ErrorBoundary> {/* Wrap entire app in error boundary */}
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/reset-password/:uidb64/:token" element={<ResetPassword />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          
          <Route path="/" element={
            <ProtectedRoute allowedRoles={['admin', 'production', 'inventory', 'analytics', 'viewer', 'customer', 'retailer']}>
              <AppContent />
            </ProtectedRoute>
          } />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
};

export default App;