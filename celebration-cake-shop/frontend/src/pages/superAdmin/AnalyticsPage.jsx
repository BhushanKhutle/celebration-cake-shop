import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
         LineChart, Line, AreaChart, Area, Legend } from 'recharts';
import { TrendingUp, Download } from 'lucide-react';
import api from '@utils/api';
import { LoadingSpinner } from '@components/ui';
import toast from 'react-hot-toast';

const PERIODS = [
  { value: '7d',  label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '3 Months' },
  { value: '1y',  label: '1 Year' },
];

const CHART_STYLE = {
  tooltip: { background: '#1f2937', border: '1px solid #374151', borderRadius: 8 },
  label:   { color: '#f9fafb' },
  axis:    { fill: '#9ca3af', fontSize: 12 },
  grid:    '#374151',
};

export default function SuperAdminAnalyticsPage() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30d');

  useEffect(() => {
    setLoading(true);
    api.get(`/super-admin/analytics?period=${period}`)
      .then(({ data: res }) => setData(res.data))
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [period]);

  const handleExport = async () => {
    try {
      const res = await api.get(`/super-admin/analytics/export?period=${period}`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `analytics-${period}-${Date.now()}.csv`; a.click();
      URL.revokeObjectURL(url);
      toast.success('Report exported');
    } catch { toast.error('Export failed'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold font-playfair text-white">Analytics</h1>
          <p className="text-gray-400 text-sm mt-0.5">Platform revenue, orders, and trends</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Period selector */}
          <div className="flex bg-gray-800 rounded-xl border border-gray-700 p-1 gap-1">
            {PERIODS.map(p => (
              <button key={p.value} onClick={() => setPeriod(p.value)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${period === p.value ? 'bg-amber-500 text-white' : 'text-gray-400 hover:text-white'}`}>
                {p.label}
              </button>
            ))}
          </div>
          <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-gray-800 border border-gray-700 rounded-xl text-sm text-gray-300 hover:text-white hover:border-amber-500 transition-all">
            <Download size={14} /> Export
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center h-64 items-center"><LoadingSpinner size="lg" /></div>
      ) : (
        <>
          {/* KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Revenue',   value: `₹${(data?.totalRevenue || 0).toLocaleString()}`,    delta: data?.revenueGrowth },
              { label: 'Total Orders',    value: (data?.totalOrders || 0).toLocaleString(),            delta: data?.ordersGrowth },
              { label: 'New Customers',   value: (data?.newCustomers || 0).toLocaleString(),           delta: data?.customerGrowth },
              { label: 'Avg Order Value', value: `₹${(data?.avgOrderValue || 0).toLocaleString()}`,   delta: data?.aovGrowth },
            ].map(({ label, value, delta }) => (
              <div key={label} className="bg-gray-800 rounded-2xl p-5 border border-gray-700">
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{label}</p>
                <p className="text-2xl font-bold text-white">{value}</p>
                {delta !== undefined && (
                  <p className={`text-xs mt-1 font-medium ${delta >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {delta >= 0 ? '↑' : '↓'} {Math.abs(delta)}% vs previous period
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Revenue over time */}
          <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
            <h2 className="font-semibold text-white mb-5">Revenue Over Time</h2>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={data?.revenueTimeline || []}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_STYLE.grid} />
                <XAxis dataKey="date" tick={CHART_STYLE.axis} />
                <YAxis tick={CHART_STYLE.axis} tickFormatter={v => `₹${v >= 1000 ? `${v/1000}k` : v}`} />
                <Tooltip contentStyle={CHART_STYLE.tooltip} labelStyle={CHART_STYLE.label}
                  formatter={v => [`₹${v.toLocaleString()}`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#f59e0b" strokeWidth={2} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Orders & Customers */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
              <h2 className="font-semibold text-white mb-5">Orders Over Time</h2>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={data?.ordersTimeline || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_STYLE.grid} />
                  <XAxis dataKey="date" tick={CHART_STYLE.axis} />
                  <YAxis tick={CHART_STYLE.axis} />
                  <Tooltip contentStyle={CHART_STYLE.tooltip} labelStyle={CHART_STYLE.label} />
                  <Line type="monotone" dataKey="orders" stroke="#f43f5e" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
              <h2 className="font-semibold text-white mb-5">Category Breakdown</h2>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={data?.categoryBreakdown || []} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_STYLE.grid} />
                  <XAxis type="number" tick={CHART_STYLE.axis} />
                  <YAxis type="category" dataKey="category" tick={CHART_STYLE.axis} width={80} />
                  <Tooltip contentStyle={CHART_STYLE.tooltip} labelStyle={CHART_STYLE.label} />
                  <Bar dataKey="orders" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top cakes table */}
          <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-700">
              <h2 className="font-semibold text-white">Top Selling Cakes</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-700/50">
                  <tr>
                    {['Rank', 'Cake', 'Category', 'Units Sold', 'Revenue'].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700/50">
                  {(data?.topCakes || []).map((cake, i) => (
                    <tr key={cake.id} className="hover:bg-gray-700/30 transition-colors">
                      <td className="px-5 py-3">
                        <span className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold flex items-center justify-center">
                          {i + 1}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-medium text-white">{cake.name}</td>
                      <td className="px-5 py-3 capitalize text-gray-300">{cake.category}</td>
                      <td className="px-5 py-3 text-gray-300">{cake.soldCount}</td>
                      <td className="px-5 py-3 font-bold text-amber-400">₹{parseFloat(cake.revenue || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                  {!data?.topCakes?.length && (
                    <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-500">No data for this period</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
