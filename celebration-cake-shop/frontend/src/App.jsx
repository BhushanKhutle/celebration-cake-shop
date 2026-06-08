/**
 * App.jsx - Main application with routing
 */
import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { fetchProfile } from './store/slices/authSlice';

// Layouts
import CustomerLayout from './components/layouts/CustomerLayout';
import AdminLayout from './components/layouts/AdminLayout';
import SuperAdminLayout from './components/layouts/SuperAdminLayout';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

// Customer pages
import HomePage from './pages/customer/HomePage';
import CatalogPage from './pages/customer/CatalogPage';
import CakeDetailPage from './pages/customer/CakeDetailPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import OrdersPage from './pages/customer/OrdersPage';
import OrderDetailPage from './pages/customer/OrderDetailPage';
import WishlistPage from './pages/customer/WishlistPage';
import ProfilePage from './pages/customer/ProfilePage';

// Admin pages
import AdminDashboard from './pages/admin/DashboardPage';
import AdminCakes from './pages/admin/CakesPage';
import AdminOrders from './pages/admin/OrdersPage';
import AdminInventory from './pages/admin/InventoryPage';
import AdminCustomers from './pages/admin/CustomersPage';
import AdminDeliveries from './pages/admin/DeliveriesPage';

// Super Admin pages
import SuperDashboard from './pages/superAdmin/DashboardPage';
import SuperUsers from './pages/superAdmin/UsersPage';
import SuperAnalytics from './pages/superAdmin/AnalyticsPage';
import SuperMonitoring from './pages/superAdmin/MonitoringPage';
import SuperAuditLogs from './pages/superAdmin/AuditLogsPage';
import SuperBranches from './pages/superAdmin/BranchesPage';

import ProtectedRoute from './components/auth/ProtectedRoute';
import NotFoundPage from './pages/NotFoundPage';

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector(s => s.auth);
  const { mode } = useSelector(s => s.theme);

  // Apply dark mode
  useEffect(() => {
    document.documentElement.classList.toggle('dark', mode === 'dark');
  }, [mode]);

  // Restore user session
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token && isAuthenticated) {
      dispatch(fetchProfile());
    }
  }, []);

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Customer Routes */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/cakes" element={<CatalogPage />} />
        <Route path="/cakes/:id" element={<CakeDetailPage />} />
        <Route element={<ProtectedRoute role="customer" />}>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Admin Routes */}
      <Route element={<ProtectedRoute roles={['admin', 'super_admin']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/cakes" element={<AdminCakes />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/inventory" element={<AdminInventory />} />
          <Route path="/admin/customers" element={<AdminCustomers />} />
          <Route path="/admin/deliveries" element={<AdminDeliveries />} />
        </Route>
      </Route>

      {/* Super Admin Routes */}
      <Route element={<ProtectedRoute roles={['super_admin']} />}>
        <Route element={<SuperAdminLayout />}>
          <Route path="/super-admin" element={<Navigate to="/super-admin/dashboard" replace />} />
          <Route path="/super-admin/dashboard" element={<SuperDashboard />} />
          <Route path="/super-admin/users" element={<SuperUsers />} />
          <Route path="/super-admin/analytics" element={<SuperAnalytics />} />
          <Route path="/super-admin/monitoring" element={<SuperMonitoring />} />
          <Route path="/super-admin/audit-logs" element={<SuperAuditLogs />} />
          <Route path="/super-admin/branches" element={<SuperBranches />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
