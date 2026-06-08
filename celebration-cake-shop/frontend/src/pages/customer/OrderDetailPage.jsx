import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Download, MapPin, Calendar, CheckCircle2, Circle, Loader2 } from 'lucide-react';
import api from '@utils/api';
import { LoadingSpinner, OrderStatusBadge } from '@components/ui';
import toast from 'react-hot-toast';

const STATUS_STEPS = ['pending', 'confirmed', 'preparing', 'baking', 'ready', 'out_for_delivery', 'delivered'];
const STATUS_LABELS = {
  pending: 'Order Placed', confirmed: 'Confirmed', preparing: 'Preparing',
  baking: 'Baking', ready: 'Ready', out_for_delivery: 'Out for Delivery', delivered: 'Delivered',
};
const STATUS_ICONS = { pending: '📝', confirmed: '✅', preparing: '👨‍🍳', baking: '🔥', ready: '🎂', out_for_delivery: '🚚', delivered: '🎉' };

export default function OrderDetailPage() {
  const { id }    = useParams();
  const [order, setOrder]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/orders/${id}`).then(({ data }) => setOrder(data.data))
      .catch(() => toast.error('Order not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownloadInvoice = async () => {
    try {
      const res = await api.get(`/orders/${id}/invoice`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a   = document.createElement('a');
      a.href = url; a.download = `invoice-${id}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Failed to download invoice'); }
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen"><LoadingSpinner size="lg" /></div>;
  if (!order) return null;

  const currentStep = STATUS_STEPS.indexOf(order.status);

  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <Link to="/orders" className="flex items-center gap-2 text-gray-500 hover:text-amber-600 transition-colors">
            <ChevronLeft size={18} /> My Orders
          </Link>
          <button onClick={handleDownloadInvoice}
            className="flex items-center gap-2 text-sm btn-secondary">
            <Download size={15} /> Invoice
          </button>
        </div>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold font-playfair text-gray-900 dark:text-white">Order #{order.id}</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
              Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        {/* Status tracker */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm mb-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-6">Order Status</h2>
          <div className="relative">
            {/* Progress line */}
            <div className="absolute top-5 left-5 right-5 h-0.5 bg-gray-200 dark:bg-gray-700" />
            <div className="absolute top-5 left-5 h-0.5 bg-amber-500 transition-all duration-700"
              style={{ width: currentStep <= 0 ? '0%' : `${(currentStep / (STATUS_STEPS.length - 1)) * 100}%` }} />
            <div className="relative flex justify-between">
              {STATUS_STEPS.map((step, idx) => {
                const done    = idx <= currentStep;
                const current = idx === currentStep;
                return (
                  <motion.div key={step} className="flex flex-col items-center gap-2"
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.08 }}>
                    <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center text-lg border-2 transition-all ${
                      done ? 'bg-amber-500 border-amber-500 shadow-md' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                    } ${current ? 'ring-4 ring-amber-200 dark:ring-amber-900' : ''}`}>
                      {STATUS_ICONS[step]}
                    </div>
                    <span className={`text-xs text-center max-w-[60px] leading-tight font-medium ${done ? 'text-amber-600 dark:text-amber-400' : 'text-gray-400'}`}>
                      {STATUS_LABELS[step]}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Delivery info */}
          {order.deliveryDate && (
            <div className="mt-6 pt-5 border-t border-amber-100 dark:border-gray-700 grid sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <Calendar className="text-amber-500 flex-shrink-0 mt-0.5" size={16} />
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Expected Delivery</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {new Date(order.deliveryDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                    {order.deliverySlot && ` · ${order.deliverySlot}`}
                  </p>
                </div>
              </div>
              {order.deliveryAddress && (
                <div className="flex items-start gap-3">
                  <MapPin className="text-amber-500 flex-shrink-0 mt-0.5" size={16} />
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Delivery Address</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {typeof order.deliveryAddress === 'string' ? order.deliveryAddress : `${order.deliveryAddress.line1}, ${order.deliveryAddress.city}`}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Order items */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm mb-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Order Items</h2>
          <div className="space-y-4">
            {(order.OrderItems || []).map(item => (
              <div key={item.id} className="flex gap-4">
                <div className="w-16 h-16 rounded-xl bg-amber-50 dark:bg-gray-800 flex-shrink-0 overflow-hidden flex items-center justify-center text-2xl">
                  {item.Cake?.imageUrl ? <img src={item.Cake.imageUrl} alt={item.Cake.name} className="w-full h-full object-cover" /> : '🎂'}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-white">{item.Cake?.name || 'Cake'}</p>
                  {item.customization && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {item.customization.flavour && <span className="badge-blue text-xs">{item.customization.flavour}</span>}
                      {item.customization.weight  && <span className="badge-amber text-xs">{item.customization.weight}</span>}
                    </div>
                  )}
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Qty: {item.quantity}</p>
                </div>
                <p className="font-semibold text-gray-900 dark:text-white">₹{parseFloat(item.totalPrice || 0).toLocaleString()}</p>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="border-t border-amber-100 dark:border-gray-700 mt-4 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-gray-600 dark:text-gray-400">
              <span>Subtotal</span><span>₹{parseFloat(order.subtotal || 0).toLocaleString()}</span>
            </div>
            {parseFloat(order.discountAmount || 0) > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span><span>−₹{parseFloat(order.discountAmount).toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600 dark:text-gray-400">
              <span>Delivery Fee</span>
              <span>{parseFloat(order.deliveryFee || 0) === 0 ? 'FREE' : `₹${order.deliveryFee}`}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900 dark:text-white text-base pt-1 border-t border-amber-100 dark:border-gray-700">
              <span>Total Paid</span>
              <span className="text-amber-600 dark:text-amber-400">₹{parseFloat(order.totalAmount || 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Payment info */}
        {order.Payment && (
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-3">Payment</h2>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Method: {order.Payment.paymentMethod || 'Card'}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Status: <span className="text-green-600 dark:text-green-400 font-medium capitalize">{order.Payment.status}</span></p>
              </div>
              <p className="font-bold text-lg text-gray-900 dark:text-white">₹{parseFloat(order.totalAmount || 0).toLocaleString()}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
