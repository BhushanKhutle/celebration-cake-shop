import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

/**
 * ProtectedRoute - guards routes based on auth and role
 * @param {string|string[]} roles - allowed roles
 * @param {string} role - single role alias
 */
const ProtectedRoute = ({ roles, role }) => {
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const allowedRoles = roles || (role ? [role] : null);

  if (allowedRoles && !allowedRoles.includes(user?.Role?.name || user?.role)) {
    // Redirect to appropriate dashboard based on user role
    const userRole = user?.Role?.name || user?.role;
    if (userRole === 'super_admin') return <Navigate to="/super-admin/dashboard" replace />;
    if (userRole === 'admin') return <Navigate to="/admin/dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
