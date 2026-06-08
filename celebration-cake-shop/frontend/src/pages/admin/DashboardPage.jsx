import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { ShoppingBag, TrendingUp, Users, Package, ChevronRight, RefreshCw } from 'lucide-react';
import api from '@utils/api';
import { StatCard, LoadingSpinner, OrderStatusBadge } from '@components/ui';
import toast from 'react-hot-toast';

export default function AdminDashboardPage() {
  const [stats, setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const { data } = await api.get('/admin/dashboard');
      setStats(data.data);
    } catch { toast.error('Failed to load dashboard'); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { fetchStats(); }, []);

  if (loading) return <div className="flex items-center justify-center h-96"><LoadingSpinner size="lg" /></div>;

  const summaryCards = [
    { label: "Today's Orders",   value: stats?.todayOrders   || 0, icon: ShoppingBag, color: 'amber',  change: '+12%' },
    { label: "Today's Revenue",  value: `₹${(stats?.todayRevenue || 0).toLocaleString()}`, icon: TrendingUp, color: 'green', change: '+8%' },
    { label: 'Pending Orders',   value: stats?.pendingOrders || 0, icon: Package,     color: 'rose',   change: null },
    { label: 'Total Customers',  value: stats?.totalCustomers || 0, icon: Users,      color: 'blue',   change: '+3%' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-playfair text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">Welcome back! Here's what's happening today.</p>
        </div>
        <button onClick={() => fetchStats(true)} disabled={refreshing}
          className="flex items-center gap-2 text-sm btn-secondary">
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {summaryCards.map((card, i) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <StatCard {...card} />
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Revenue chart */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-5">Revenue (Last 7 Days)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats?.revenueChart || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₹${v/1000}k`} />
              <Tooltip formatter={v => [`₹${v.toLocaleString()}`, 'Revenue']} />
              <Bar dataKey="revenue" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Orders chart */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-5">Orders (Last 7 Days)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={stats?.ordersChart || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={v => [v, 'Orders']} />
              <Line type="monotone" dataKey="orders" stroke="#f43f5e" strokeWidth={2} dot={{ r: 4, fill: '#f43f5e' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-amber-100 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-amber-100 dark:border-gray-800">
          <h2 className="font-semibold text-gray-900 dark:text-white">Recent Orders</h2>
          <Link to="/admin/orders" className="text-sm text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1">
            View All <ChevronRight size={14} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-amber-50 dark:bg-gray-800/50">
              <tr>
                {['Order', 'Customer', 'Items', 'Amount', 'Status', 'Date'].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-50 dark:divide-gray-800">
              {(stats?.recentOrders || []).map(order => (
                <tr key={order.id} className="hover:bg-amber-50/50 dark:hover:bg-gray-800/30 transition-colors">
                  <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">#{order.id}</td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{order.User?.name || '—'}</td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{order.OrderItems?.length || 0}</td>
                  <td className="px-5 py-3 font-semibold text-amber-600 dark:text-amber-400">₹{parseFloat(order.totalAmount || 0).toLocaleString()}</td>
                  <td className="px-5 py-3"><OrderStatusBadge status={order.status} /></td>
                  <td className="px-5 py-3 text-gray-500 dark:text-gray-400">
                    {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </td>
                </tr>
              ))}
              {!(stats?.recentOrders?.length) && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-gray-400">No orders yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top cakes + Low stock */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Top Selling Cakes</h2>
          <div className="space-y-3">
            {(stats?.topCakes || []).map((c, i) => (
              <div key={c.id} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 text-xs font-bold flex items-center justify-center">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{c.name}</p>
                  <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-1.5 mt-1">
                    <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, (c.soldCount / (stats.topCakes[0]?.soldCount || 1)) * 100)}%` }} />
                  </div>
                </div>
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">{c.soldCount} sold</span>
              </div>
            ))}
            {!stats?.topCakes?.length && <p className="text-gray-400 text-sm">No data yet</p>}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Low Stock Alert</h2>
          <div className="space-y-3">
            {(stats?.lowStock || []).map(item => (
              <div key={item.id} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{item.Cake?.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{item.Branch?.name}</p>
                </div>
                <span className={`badge-${item.quantity <= 2 ? 'red' : 'amber'} text-xs`}>
                  {item.quantity} left
                </span>
              </div>
            ))}
            {!stats?.lowStock?.length && <p className="text-gray-400 text-sm text-center py-4">All items well stocked ✓</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
