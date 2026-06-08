import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { TrendingUp, Users, ShoppingBag, Building2, DollarSign, Activity } from 'lucide-react';
import api from '@utils/api';
import { StatCard, LoadingSpinner, OrderStatusBadge } from '@components/ui';
import toast from 'react-hot-toast';

const PIE_COLORS = ['#f59e0b', '#f43f5e', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899'];

export default function SuperAdminDashboardPage() {
  const [stats, setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/super-admin/analytics/overview')
      .then(({ data }) => setStats(data.data))
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-96"><LoadingSpinner size="lg" /></div>;

  const summaryCards = [
    { label: 'Total Revenue',    value: `₹${(stats?.totalRevenue || 0).toLocaleString()}`,    icon: TrendingUp, color: 'green',  change: `+${stats?.revenueGrowth || 0}%` },
    { label: 'Total Orders',     value: (stats?.totalOrders || 0).toLocaleString(),            icon: ShoppingBag, color: 'amber', change: null },
    { label: 'Total Users',      value: (stats?.totalUsers || 0).toLocaleString(),             icon: Users,      color: 'blue',   change: `+${stats?.newUsersThisMonth || 0} this month` },
    { label: 'Active Branches',  value: stats?.activeBranches || 0,                            icon: Building2,  color: 'purple', change: null },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-playfair text-white">Super Admin Dashboard</h1>
        <p className="text-gray-400 text-sm mt-0.5">Platform-wide overview and analytics</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {summaryCards.map((card, i) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <StatCard {...card} dark />
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
          <h2 className="font-semibold text-white mb-5">Monthly Revenue</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats?.monthlyRevenue || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="month" tick={{ fill: '#9ca3af', fontSize: 12 }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} tickFormatter={v => `₹${v/1000}k`} />
              <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
                formatter={v => [`₹${v.toLocaleString()}`, 'Revenue']} labelStyle={{ color: '#f9fafb' }} />
              <Bar dataKey="revenue" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
          <h2 className="font-semibold text-white mb-5">Revenue by Branch</h2>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={stats?.branchRevenue || []} cx="50%" cy="50%" outerRadius={80}
                dataKey="revenue" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}>
                {(stats?.branchRevenue || []).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
                formatter={v => [`₹${v.toLocaleString()}`, 'Revenue']} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Branch performance table */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-700">
          <h2 className="font-semibold text-white">Branch Performance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-700/50">
              <tr>
                {['Branch', 'City', 'Total Orders', 'Revenue', 'Avg Order', 'Status'].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700/50">
              {(stats?.branchStats || []).map(b => (
                <tr key={b.id} className="hover:bg-gray-700/30 transition-colors">
                  <td className="px-5 py-3 font-medium text-white">{b.name}</td>
                  <td className="px-5 py-3 text-gray-300">{b.city}</td>
                  <td className="px-5 py-3 text-gray-300">{b.orderCount || 0}</td>
                  <td className="px-5 py-3 font-bold text-amber-400">₹{parseFloat(b.revenue || 0).toLocaleString()}</td>
                  <td className="px-5 py-3 text-gray-300">
                    ₹{b.orderCount ? Math.round((b.revenue || 0) / b.orderCount).toLocaleString() : 0}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`badge-${b.isActive ? 'green' : 'red'} text-xs`}>{b.isActive ? 'Active' : 'Inactive'}</span>
                  </td>
                </tr>
              ))}
              {!stats?.branchStats?.length && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-gray-500">No branch data available</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
