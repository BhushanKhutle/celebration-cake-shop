import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard, Users, TrendingUp, Monitor, FileText, GitBranch,
  LogOut, Sun, Moon, Bell, ChefHat, Shield, Menu
} from 'lucide-react';
import { logout } from '../../store/slices/authSlice';
import { toggleTheme } from '../../store/slices/themeSlice';

const NAV = [
  { to: '/super-admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/super-admin/users', icon: Users, label: 'User Management' },
  { to: '/super-admin/analytics', icon: TrendingUp, label: 'Analytics' },
  { to: '/super-admin/monitoring', icon: Monitor, label: 'Monitoring' },
  { to: '/super-admin/audit-logs', icon: FileText, label: 'Audit Logs' },
  { to: '/super-admin/branches', icon: GitBranch, label: 'Branches' },
];

export default function SuperAdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector(s => s.auth);
  const { mode } = useSelector(s => s.theme);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login');
  };

  const Sidebar = () => (
    <aside className="w-64 flex flex-col h-full bg-gray-900 text-gray-300">
      <div className="p-4 flex items-center gap-3 border-b border-gray-700">
        <div className="w-9 h-9 bg-amber-600 rounded-xl flex items-center justify-center">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="font-display font-bold text-sm text-amber-400">Super Admin</p>
          <p className="text-xs text-gray-500">Full Access</p>
        </div>
      </div>
      <nav className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto">
        {NAV.map(item => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm ${
                active
                  ? 'bg-amber-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-amber-400'
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {item.label}
            </Link>
          );
        })}
        <div className="mt-auto pt-3 border-t border-gray-700">
          <Link to="/admin/dashboard" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-400 hover:bg-gray-800 text-sm">
            ← Admin Panel
          </Link>
          <Link to="/" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-400 hover:bg-gray-800 text-sm">
            ← Customer View
          </Link>
        </div>
      </nav>
      <div className="p-3 border-t border-gray-700">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-8 h-8 rounded-full bg-amber-600 flex items-center justify-center">
            <span className="text-white text-sm font-bold">{user?.firstName?.[0]}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs text-amber-400">Super Admin</p>
          </div>
          <button onClick={handleLogout} className="p-1 hover:text-red-400 transition-colors" title="Logout">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-gray-950 overflow-hidden">
      <div className="hidden md:flex"><Sidebar /></div>
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative flex h-full"><Sidebar /></div>
        </div>
      )}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 bg-gray-900 border-b border-gray-700 flex items-center gap-3 px-4">
          <button className="md:hidden text-gray-400 hover:text-white" onClick={() => setMobileOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="font-display font-bold text-white text-lg">
            {NAV.find(n => n.to === location.pathname)?.label || 'Super Admin'}
          </h1>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => dispatch(toggleTheme())} className="p-2 text-gray-400 hover:text-white">
              {mode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button className="p-2 text-gray-400 hover:text-white relative">
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6 bg-gray-950 text-gray-100">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
