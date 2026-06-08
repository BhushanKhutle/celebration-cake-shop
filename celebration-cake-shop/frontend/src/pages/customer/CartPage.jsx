import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Trash2, Plus, Minus, Tag, ChevronRight, Cake } from 'lucide-react';
import {
  removeFromCart, updateQuantity, applyCoupon, removeCoupon,
  selectCartTotal, selectCartCount,
} from '@store/slices/cartSlice';
import { EmptyState } from '@components/ui';
import api from '@utils/api';
import toast from 'react-hot-toast';

export default function CartPage() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const { items, coupon } = useSelector(s => s.cart);
  const total     = useSelector(selectCartTotal);
  const count     = useSelector(selectCartCount);

  const [couponCode, setCouponCode] = useState('');
  const [applying, setApplying]     = useState(false);

  const DELIVERY_FEE = total >= 500 ? 0 : 49;
  const discount     = coupon ? (coupon.type === 'percentage' ? Math.round(total * coupon.value / 100) : coupon.value) : 0;
  const grandTotal   = Math.max(0, total - discount + DELIVERY_FEE);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setApplying(true);
    try {
      const { data } = await api.post('/coupons/validate', { code: couponCode, orderAmount: total });
      dispatch(applyCoupon({ code: couponCode, ...data.data }));
      toast.success(`Coupon applied! You saved ₹${data.data.type === 'percentage' ? Math.round(total * data.data.value / 100) : data.data.value}`);
      setCouponCode('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid coupon');
    } finally {
      setApplying(false);
    }
  };

  if (count === 0) return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950 flex items-center justify-center">
      <EmptyState icon={ShoppingCart} title="Your cart is empty"
        message="Add some delicious cakes to get started!"
        action={{ label: 'Browse Cakes', onClick: () => navigate('/catalog') }} />
    </div>
  );

  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold font-playfair text-gray-900 dark:text-white mb-8">
          Your Cart <span className="text-amber-500">({count})</span>
        </h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart items */}
          <div className="lg:col-span-2 space-y-4">
            <AnimatePresence>
              {items.map(item => (
                <motion.div key={`${item.id}-${JSON.stringify(item.customization)}`}
                  initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20, height: 0 }}
                  className="bg-white dark:bg-gray-900 rounded-2xl p-4 border border-amber-100 dark:border-gray-800 shadow-sm flex gap-4">
                  
                  {/* Image */}
                  <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-amber-100 to-rose-100 dark:from-gray-700 dark:to-gray-800 flex-shrink-0 overflow-hidden">
                    {item.imageUrl
                      ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center text-3xl">🎂</div>}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 dark:text-white truncate">{item.name}</h3>
                    {item.customization && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {item.customization.flavour && <span className="badge-blue text-xs">{item.customization.flavour}</span>}
                        {item.customization.weight  && <span className="badge-amber text-xs">{item.customization.weight}</span>}
                        {item.customization.message && (
                          <span className="badge-gray text-xs truncate max-w-[120px]">"{item.customization.message}"</span>
                        )}
                      </div>
                    )}
                    <p className="text-amber-600 dark:text-amber-400 font-bold mt-2">
                      ₹{(item.price * item.quantity).toLocaleString()}
                    </p>
                  </div>

                  {/* Quantity + remove */}
                  <div className="flex flex-col items-end justify-between">
                    <button onClick={() => dispatch(removeFromCart(item.id))}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                      <Trash2 size={16} />
                    </button>
                    <div className="flex items-center gap-1 bg-amber-50 dark:bg-gray-800 rounded-xl p-1">
                      <button onClick={() => dispatch(updateQuantity({ id: item.id, quantity: item.quantity - 1 }))}
                        className="w-7 h-7 rounded-lg hover:bg-white dark:hover:bg-gray-700 flex items-center justify-center transition-colors">
                        <Minus size={12} />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold text-gray-900 dark:text-white">{item.quantity}</span>
                      <button onClick={() => dispatch(updateQuantity({ id: item.id, quantity: item.quantity + 1 }))}
                        className="w-7 h-7 rounded-lg hover:bg-white dark:hover:bg-gray-700 flex items-center justify-center transition-colors">
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Order summary */}
          <div className="space-y-4">
            {/* Coupon */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-amber-100 dark:border-gray-800 shadow-sm">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <Tag size={16} className="text-amber-500" /> Apply Coupon
              </h3>
              {coupon ? (
                <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800">
                  <div>
                    <p className="font-semibold text-green-700 dark:text-green-400">{coupon.code}</p>
                    <p className="text-xs text-green-600 dark:text-green-500">You saved ₹{discount.toLocaleString()}!</p>
                  </div>
                  <button onClick={() => dispatch(removeCoupon())} className="text-red-400 hover:text-red-600 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input type="text" placeholder="Enter code" value={couponCode}
                    onChange={e => setCouponCode(e.target.value.toUpperCase())}
                    onKeyDown={e => e.key === 'Enter' && handleApplyCoupon()}
                    className="input flex-1 uppercase font-mono text-sm" />
                  <button onClick={handleApplyCoupon} disabled={applying}
                    className="btn-secondary text-sm px-4">
                    {applying ? '...' : 'Apply'}
                  </button>
                </div>
              )}
              <p className="text-xs text-gray-400 mt-2">Try: CAKE10, SWEET50, NEWUSER</p>
            </div>

            {/* Summary */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-amber-100 dark:border-gray-800 shadow-sm">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Order Summary</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Subtotal ({count} items)</span>
                  <span>₹{total.toLocaleString()}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600 dark:text-green-400">
                    <span>Coupon Discount</span>
                    <span>−₹{discount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Delivery Fee {total >= 500 && <span className="text-green-500">(Free!)</span>}</span>
                  <span>{DELIVERY_FEE === 0 ? 'FREE' : `₹${DELIVERY_FEE}`}</span>
                </div>
                <div className="border-t border-amber-100 dark:border-gray-700 pt-3 flex justify-between font-bold text-gray-900 dark:text-white text-base">
                  <span>Total</span>
                  <span className="text-amber-600 dark:text-amber-400">₹{grandTotal.toLocaleString()}</span>
                </div>
              </div>

              {total < 500 && (
                <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg p-2 mt-3">
                  Add ₹{(500 - total).toLocaleString()} more for free delivery!
                </p>
              )}

              <button onClick={() => navigate('/checkout')} className="btn-primary w-full justify-center mt-5 py-3.5">
                Proceed to Checkout <ChevronRight size={18} />
              </button>
              <Link to="/catalog" className="block text-center text-sm text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 mt-3 transition-colors">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
