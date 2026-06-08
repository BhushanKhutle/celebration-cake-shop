import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, ChevronDown, X, Package } from 'lucide-react';
import api from '@utils/api';
import { LoadingSpinner, EmptyState, OrderStatusBadge, Modal } from '@components/ui';
import toast from 'react-hot-toast';

const STATUSES = ['pending', 'confirmed', 'preparing', 'baking', 'ready', 'out_for_delivery', 'delivered', 'cancelled'];

function StatusUpdateModal({ order, onClose, onUpdate }) {
  const [newStatus, setNewStatus] = useState(order.status);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (newStatus === order.status) return onClose();
    setSaving(true);
    try {
      await api.patch(`/orders/${order.id}/status`, { status: newStatus });
      toast.success(`Order #${order.id} status updated`);
      onUpdate(order.id, newStatus);
      onClose();
    } catch { toast.error('Update failed'); }
    finally { setSaving(false); }
  };

  const statusIdx = STATUSES.indexOf(order.status);

  return (
    <Modal onClose={onClose} title={`Update Order #${order.id}`}>
      <div className="space-y-4">
        <div className="bg-amber-50 dark:bg-gray-800 rounded-xl p-4 text-sm space-y-1">
          <p><span className="text-gray-500 dark:text-gray-400">Customer:</span> <span className="font-medium text-gray-900 dark:text-white">{order.User?.name}</span></p>
          <p><span className="text-gray-500 dark:text-gray-400">Amount:</span> <span className="font-bold text-amber-600 dark:text-amber-400">₹{parseFloat(order.totalAmount || 0).toLocaleString()}</span></p>
          <p><span className="text-gray-500 dark:text-gray-400">Items:</span> {order.OrderItems?.length || 0}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">New Status</label>
          <div className="space-y-2">
            {STATUSES.map((s, i) => (
              <button key={s} onClick={() => setNewStatus(s)}
                disabled={i < statusIdx && s !== 'cancelled'}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left disabled:opacity-40 disabled:cursor-not-allowed ${
                  newStatus === s ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20' : 'border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-700'
                }`}>
                <div className={`w-3 h-3 rounded-full ${newStatus === s ? 'bg-amber-500' : 'bg-gray-200 dark:bg-gray-600'}`} />
                <span className="capitalize text-sm font-medium text-gray-800 dark:text-white">{s.replace(/_/g, ' ')}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
            {saving ? <LoadingSpinner size="sm" /> : 'Update Status'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function AdminOrdersPage() {
  const [orders, setOrders]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      params.set('page', page);
      params.set('limit', 20);
      const { data } = await api.get(`/admin/orders?${params}`);
      setOrders(data.data || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch { toast.error('Failed to load orders'); }
    finally { setLoading(false); }
  }, [search, statusFilter, page]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusUpdate = (orderId, newStatus) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold font-playfair text-gray-900 dark:text-white">Orders</h1>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Search by order ID or customer..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} className="input pl-9 w-full" />
        </div>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }} className="input w-48">
          <option value="all">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s} className="capitalize">{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center h-48 items-center"><LoadingSpinner size="lg" /></div>
      ) : orders.length === 0 ? (
        <EmptyState icon={Package} title="No orders found" message="Try adjusting your search or filter." />
      ) : (
        <>
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-amber-100 dark:border-gray-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-amber-50 dark:bg-gray-800/50">
                  <tr>
                    {['Order', 'Customer', 'Items', 'Amount', 'Delivery Date', 'Status', 'Action'].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-50 dark:divide-gray-800">
                  {orders.map(order => (
                    <tr key={order.id} className="hover:bg-amber-50/50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="px-5 py-3 font-mono font-medium text-gray-900 dark:text-white">#{order.id}</td>
                      <td className="px-5 py-3">
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{order.User?.name}</p>
                          <p className="text-xs text-gray-400">{order.User?.email}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-gray-600 dark:text-gray-300">{order.OrderItems?.length || 0}</td>
                      <td className="px-5 py-3 font-semibold text-amber-600 dark:text-amber-400">₹{parseFloat(order.totalAmount || 0).toLocaleString()}</td>
                      <td className="px-5 py-3 text-gray-500 dark:text-gray-400 text-xs">
                        {order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
                        {order.deliverySlot && <span className="block">{order.deliverySlot.split('–')[0].trim()}</span>}
                      </td>
                      <td className="px-5 py-3"><OrderStatusBadge status={order.status} /></td>
                      <td className="px-5 py-3">
                        <button onClick={() => setSelectedOrder(order)}
                          className="text-xs btn-secondary px-3 py-1.5">
                          Update
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button onClick={() => setPage(p => p - 1)} disabled={page === 1}
                className="px-4 py-2 rounded-lg bg-white dark:bg-gray-800 border border-amber-100 dark:border-gray-700 disabled:opacity-40 text-sm">
                Previous
              </button>
              <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
              <button onClick={() => setPage(p => p + 1)} disabled={page === totalPages}
                className="px-4 py-2 rounded-lg bg-white dark:bg-gray-800 border border-amber-100 dark:border-gray-700 disabled:opacity-40 text-sm">
                Next
              </button>
            </div>
          )}
        </>
      )}

      <AnimatePresence>
        {selectedOrder && (
          <StatusUpdateModal order={selectedOrder} onClose={() => setSelectedOrder(null)}
            onUpdate={handleStatusUpdate} />
        )}
      </AnimatePresence>
    </div>
  );
}
