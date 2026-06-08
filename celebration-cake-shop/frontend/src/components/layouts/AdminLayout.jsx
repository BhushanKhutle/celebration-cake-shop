import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard, Cake, ShoppingBag, Package, Users, Truck,
  ChevronLeft, ChevronRight, LogOut, Sun, Moon, Bell, ChefHat, Menu
} from 'lucide-react';
import { logout } from '../../store/slices/authSlice';
import { toggleTheme } from '../../store/slices/themeSlice';

const NAV = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/cakes', icon: Cake, label: 'Cakes' },
  { to: '/admin/orders', icon: ShoppingBag, label: 'Orders' },
  { to: '/admin/inventory', icon: Package, label: 'Inventory' },
  { to: '/admin/customers', icon: Users, label: 'Customers' },
  { to: '/admin/deliveries', icon: Truck, label: 'Deliveries' },
];

export default function AdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector(s => s.auth);
  const { mode } = useSelector(s => s.theme);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login');
  };

  const NavItem = ({ item }) => {
    const active = location.pathname === item.to;
    return (
      <Link
        to={item.to}
        onClick={() => setMobileOpen(false)}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
          active
            ? 'bg-amber-600 text-white shadow-md'
            : 'text-gray-600 dark:text-gray-400 hover:bg-amber-50 dark:hover:bg-gray-700 hover:text-amber-700 dark:hover:text-amber-400'
        }`}
      >
        <item.icon className="w-5 h-5 flex-shrink-0" />
        {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
      </Link>
    );
  };

  const Sidebar = ({ mobile = false }) => (
    <aside className={`${mobile ? 'w-64' : collapsed ? 'w-16' : 'w-64'} flex flex-col h-full bg-white dark:bg-gray-900 border-r border-amber-100 dark:border-gray-700 transition-all duration-300`}>
      {/* Logo */}
      <div className="p-4 flex items-center gap-3 border-b border-amber-100 dark:border-gray-700">
        <div className="w-9 h-9 bg-amber-600 rounded-xl flex items-center justify-center flex-shrink-0">
          <ChefHat className="w-5 h-5 text-white" />
        </div>
        {(!collapsed || mobile) && (
          <div>
            <p className="font-display font-bold text-sm text-amber-700 dark:text-amber-400">Admin Panel</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Cake Shop</p>
          </div>
        )}
        {!mobile && (
          <button onClick={() => setCollapsed(!collapsed)} className="ml-auto p-1 hover:bg-amber-50 dark:hover:bg-gray-700 rounded-lg">
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto">
        {NAV.map(item => <NavItem key={item.to} item={item} />)}
        <div className="mt-auto pt-3 border-t border-amber-100 dark:border-gray-700">
          <Link to="/" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-amber-50 dark:hover:bg-gray-700 text-sm">
            ← Customer View
          </Link>
        </div>
      </nav>

      {/* User */}
      <div className="p-3 border-t border-amber-100 dark:border-gray-700">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-8 h-8 rounded-full bg-amber-600 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-sm font-bold">{user?.firstName?.[0]}</span>
          </div>
          {(!collapsed || mobile) && (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.Role?.name || 'admin'}</p>
            </div>
          )}
          <button onClick={handleLogout} className="p-1 hover:text-red-500 transition-colors" title="Logout">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-amber-50 dark:bg-gray-950 overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative flex h-full">
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-14 bg-white dark:bg-gray-900 border-b border-amber-100 dark:border-gray-700 flex items-center gap-3 px-4">
          <button className="md:hidden btn-ghost p-2" onClick={() => setMobileOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="font-display font-bold text-gray-800 dark:text-white text-lg">
            {NAV.find(n => n.to === location.pathname)?.label || 'Admin'}
          </h1>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => dispatch(toggleTheme())} className="btn-ghost p-2">
              {mode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button className="btn-ghost p-2 relative">
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
