import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, Mail, Phone, Calendar, Truck, MapPin } from 'lucide-react';
import api from '@utils/api';
import { LoadingSpinner, EmptyState } from '@components/ui';
import toast from 'react-hot-toast';

// ── CustomersPage ──────────────────────────────────────────────────────────
export function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const params = search ? `?search=${encodeURIComponent(search)}` : '';
        const { data } = await api.get(`/admin/customers${params}`);
        setCustomers(data.data || []);
      } catch { toast.error('Failed to load customers'); }
      finally { setLoading(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold font-playfair text-gray-900 dark:text-white">Customers</h1>
        <span className="badge-blue">{customers.length} total</span>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
        <input type="text" placeholder="Search by name or email..." value={search}
          onChange={e => setSearch(e.target.value)} className="input pl-9 w-full max-w-sm" />
      </div>

      {loading ? (
        <div className="flex justify-center h-48 items-center"><LoadingSpinner size="lg" /></div>
      ) : customers.length === 0 ? (
        <EmptyState icon={Users} title="No customers found" message="Customers will appear here once they register." />
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-amber-100 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-amber-50 dark:bg-gray-800/50">
                <tr>
                  {['Customer', 'Contact', 'Orders', 'Total Spent', 'Joined'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-50 dark:divide-gray-800">
                {customers.map((c, i) => (
                  <motion.tr key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                    className="hover:bg-amber-50/50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {c.name?.[0] || 'U'}
                        </div>
                        <span className="font-medium text-gray-900 dark:text-white">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="space-y-0.5">
                        <p className="flex items-center gap-1 text-gray-600 dark:text-gray-300 text-xs"><Mail size={11} />{c.email}</p>
                        {c.phone && <p className="flex items-center gap-1 text-gray-500 dark:text-gray-400 text-xs"><Phone size={11} />{c.phone}</p>}
                      </div>
                    </td>
                    <td className="px-5 py-3 font-semibold text-gray-900 dark:text-white">{c.orderCount || 0}</td>
                    <td className="px-5 py-3 font-bold text-amber-600 dark:text-amber-400">
                      ₹{parseFloat(c.totalSpent || 0).toLocaleString()}
                    </td>
                    <td className="px-5 py-3 text-gray-500 dark:text-gray-400 text-xs">
                      {new Date(c.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── DeliveriesPage ─────────────────────────────────────────────────────────
export function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/admin/deliveries?date=${dateFilter}`);
        setDeliveries(data.data || []);
      } catch { toast.error('Failed to load deliveries'); }
      finally { setLoading(false); }
    };
    fetch();
  }, [dateFilter]);

  const slotGroups = deliveries.reduce((acc, d) => {
    const slot = d.deliverySlot || 'Unscheduled';
    if (!acc[slot]) acc[slot] = [];
    acc[slot].push(d);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold font-playfair text-gray-900 dark:text-white">
          Deliveries
        </h1>
        <div className="flex items-center gap-3">
          <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}
            className="input" />
          <span className="badge-amber">{deliveries.length} orders</span>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center h-48 items-center"><LoadingSpinner size="lg" /></div>
      ) : deliveries.length === 0 ? (
        <EmptyState icon={Truck} title="No deliveries scheduled"
          message={`No deliveries for ${new Date(dateFilter).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}`} />
      ) : (
        <div className="space-y-6">
          {Object.entries(slotGroups).sort().map(([slot, orders]) => (
            <div key={slot} className="bg-white dark:bg-gray-900 rounded-2xl border border-amber-100 dark:border-gray-800 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 bg-amber-50 dark:bg-gray-800/50 border-b border-amber-100 dark:border-gray-700">
                <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                  <Truck size={16} className="text-amber-500" /> {slot}
                </h3>
                <span className="badge-blue text-xs">{orders.length} orders</span>
              </div>
              <div className="divide-y divide-amber-50 dark:divide-gray-800">
                {orders.map(order => (
                  <div key={order.id} className="flex items-start gap-4 p-5">
                    <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 dark:text-amber-400 font-bold text-sm flex-shrink-0">
                      #{order.id}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-gray-900 dark:text-white">{order.User?.name}</p>
                        <span className="font-bold text-amber-600 dark:text-amber-400 text-sm">₹{parseFloat(order.totalAmount || 0).toLocaleString()}</span>
                      </div>
                      <p className="flex items-start gap-1 text-xs text-gray-500 dark:text-gray-400">
                        <MapPin size={11} className="mt-0.5 flex-shrink-0" />
                        {typeof order.deliveryAddress === 'object'
                          ? `${order.deliveryAddress?.line1 || ''}, ${order.deliveryAddress?.city || ''} – ${order.deliveryAddress?.pincode || ''}`
                          : order.deliveryAddress || 'N/A'}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5">
                        <Phone size={11} />
                        {typeof order.deliveryAddress === 'object' ? order.deliveryAddress?.phone : order.User?.phone || 'N/A'}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {(order.OrderItems || []).map(item => (
                          <span key={item.id} className="text-xs bg-amber-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-md">
                            {item.Cake?.name} ×{item.quantity}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default CustomersPage;
