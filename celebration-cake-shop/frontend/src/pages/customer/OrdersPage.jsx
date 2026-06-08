import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Package, ChevronRight, Clock, Search } from 'lucide-react';
import api from '@utils/api';
import { LoadingSpinner, EmptyState, OrderStatusBadge } from '@components/ui';
import toast from 'react-hot-toast';

export default function OrdersPage() {
  const [orders, setOrders]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');

  useEffect(() => {
    api.get('/orders').then(({ data }) => setOrders(data.data || []))
      .catch(() => toast.error('Failed to load orders'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = orders.filter(o =>
    o.id.toString().includes(search) ||
    o.status?.toLowerCase().includes(search.toLowerCase())
  );

  const statusColor = {
    pending:          'badge-gray',
    confirmed:        'badge-blue',
    preparing:        'badge-amber',
    baking:           'badge-amber',
    ready:            'badge-green',
    out_for_delivery: 'badge-blue',
    delivered:        'badge-green',
    cancelled:        'badge-red',
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold font-playfair text-gray-900 dark:text-white">My Orders</h1>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input type="text" placeholder="Search..." value={search}
              onChange={e => setSearch(e.target.value)}
              className="input pl-9 w-48 text-sm" />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={Package} title="No orders yet"
            message="Your order history will appear here."
            action={{ label: 'Order a Cake', onClick: () => window.location.href = '/catalog' }} />
        ) : (
          <div className="space-y-4">
            {filtered.map((order, i) => (
              <motion.div key={order.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Link to={`/orders/${order.id}`}
                  className="block bg-white dark:bg-gray-900 rounded-2xl p-5 border border-amber-100 dark:border-gray-800 shadow-sm hover:shadow-md hover:border-amber-300 dark:hover:border-amber-700 transition-all group">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-bold text-gray-900 dark:text-white">Order #{order.id}</span>
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1"><Clock size={13} />
                          {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                        <span>{order.OrderItems?.length || 0} item(s)</span>
                      </div>
                      {order.OrderItems?.slice(0, 2).map(item => (
                        <p key={item.id} className="text-sm text-gray-600 dark:text-gray-300 mt-1">• {item.Cake?.name} ×{item.quantity}</p>
                      ))}
                      {(order.OrderItems?.length || 0) > 2 && (
                        <p className="text-xs text-gray-400 mt-1">+{order.OrderItems.length - 2} more</p>
                      )}
                    </div>
                    <div className="text-right ml-4">
                      <p className="font-bold text-amber-600 dark:text-amber-400 text-lg">₹{parseFloat(order.totalAmount || 0).toLocaleString()}</p>
                      <ChevronRight className="ml-auto mt-2 text-gray-300 group-hover:text-amber-500 transition-colors" size={18} />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
