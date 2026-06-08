import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { MapPin, Calendar, Clock, CreditCard, Lock, ChevronLeft } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import api from '@utils/api';
import { clearCart, selectCartTotal } from '@store/slices/cartSlice';
import { LoadingSpinner } from '@components/ui';
import toast from 'react-hot-toast';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY || 'pk_test_demo');

const TIME_SLOTS = ['09:00 AM – 11:00 AM', '11:00 AM – 01:00 PM', '02:00 PM – 04:00 PM', '04:00 PM – 06:00 PM', '06:00 PM – 08:00 PM'];

function CheckoutForm({ orderData, onSuccess }) {
  const stripe   = useStripe();
  const elements = useElements();
  const dispatch = useDispatch();
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);
    try {
      // Create order + payment intent
      const { data: orderRes } = await api.post('/orders', orderData);
      const { data: payRes }   = await api.post('/payments/create-intent', { orderId: orderRes.data.id });

      const { error, paymentIntent } = await stripe.confirmCardPayment(payRes.data.clientSecret, {
        payment_method: { card: elements.getElement(CardElement) },
      });

      if (error) {
        toast.error(error.message);
      } else if (paymentIntent.status === 'succeeded') {
        dispatch(clearCart());
        toast.success('Order placed successfully! 🎂');
        onSuccess(orderRes.data.id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 border border-amber-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800">
        <CardElement options={{
          style: {
            base: { fontSize: '16px', color: '#374151', '::placeholder': { color: '#9ca3af' } },
            invalid: { color: '#ef4444' },
          },
        }} />
      </div>
      <p className="text-xs text-gray-400 flex items-center gap-1">
        <Lock size={12} /> Secured by Stripe. Test card: 4242 4242 4242 4242
      </p>
      <button type="submit" disabled={!stripe || processing} className="btn-primary w-full justify-center py-3.5">
        {processing ? <><LoadingSpinner size="sm" /> Processing...</> : <>
          <CreditCard size={18} /> Pay & Place Order
        </>}
      </button>
    </form>
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);
  const { items, coupon } = useSelector(s => s.cart);
  const subtotal   = useSelector(selectCartTotal);
  const discount   = coupon ? (coupon.type === 'percentage' ? Math.round(subtotal * coupon.value / 100) : coupon.value) : 0;
  const delivery   = subtotal >= 500 ? 0 : 49;
  const grandTotal = Math.max(0, subtotal - discount + delivery);

  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate  = tomorrow.toISOString().split('T')[0];

  const [address, setAddress] = useState({
    line1: user?.address || '', city: '', state: 'Maharashtra', pincode: '', phone: user?.phone || '',
  });
  const [delivery_date, setDeliveryDate] = useState(minDate);
  const [delivery_slot, setDeliverySlot] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState('');
  const [step, setStep] = useState(1); // 1: address, 2: payment

  const handleAddressNext = (e) => {
    e.preventDefault();
    if (!address.line1 || !address.city || !address.pincode || !address.phone)
      return toast.error('Please fill all required fields');
    if (!/^\d{6}$/.test(address.pincode)) return toast.error('Invalid pincode');
    if (!/^\d{10}$/.test(address.phone)) return toast.error('Invalid phone number');
    setStep(2);
  };

  const orderData = {
    items: items.map(i => ({ cakeId: i.id, quantity: i.quantity, customization: i.customization })),
    deliveryAddress: address,
    deliveryDate: delivery_date,
    deliverySlot: delivery_slot,
    notes,
    couponCode: coupon?.code,
  };

  if (items.length === 0) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <button onClick={() => step === 2 ? setStep(1) : navigate('/cart')}
          className="flex items-center gap-2 text-gray-500 hover:text-amber-600 mb-6 transition-colors">
          <ChevronLeft size={18} /> {step === 2 ? 'Back to Delivery' : 'Back to Cart'}
        </button>

        <h1 className="text-3xl font-bold font-playfair text-gray-900 dark:text-white mb-8">Checkout</h1>

        {/* Steps */}
        <div className="flex items-center gap-4 mb-8">
          {[{ n: 1, label: 'Delivery' }, { n: 2, label: 'Payment' }].map(({ n, label }, i) => (
            <div key={n} className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${step >= n ? 'bg-amber-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500'}`}>{n}</div>
              <span className={`font-medium ${step >= n ? 'text-gray-900 dark:text-white' : 'text-gray-400'}`}>{label}</span>
              {i < 1 && <div className={`flex-1 h-0.5 w-16 ${step >= 2 ? 'bg-amber-500' : 'bg-gray-200 dark:bg-gray-700'}`} />}
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {step === 1 ? (
              <motion.form initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} onSubmit={handleAddressNext}
                className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm space-y-5">
                <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2 text-lg">
                  <MapPin size={18} className="text-amber-500" /> Delivery Address
                </h2>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address Line 1 *</label>
                  <input type="text" required className="input w-full" placeholder="House No., Street, Area"
                    value={address.line1} onChange={e => setAddress(p => ({ ...p, line1: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">City *</label>
                    <input type="text" required className="input w-full" placeholder="Mumbai"
                      value={address.city} onChange={e => setAddress(p => ({ ...p, city: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pincode *</label>
                    <input type="text" required maxLength={6} className="input w-full" placeholder="400001"
                      value={address.pincode} onChange={e => setAddress(p => ({ ...p, pincode: e.target.value.replace(/\D/g, '') }))} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone Number *</label>
                  <input type="tel" required maxLength={10} className="input w-full" placeholder="9876543210"
                    value={address.phone} onChange={e => setAddress(p => ({ ...p, phone: e.target.value.replace(/\D/g, '') }))} />
                </div>

                <div className="border-t border-amber-100 dark:border-gray-700 pt-5">
                  <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2 text-lg mb-4">
                    <Calendar size={18} className="text-amber-500" /> Delivery Schedule
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Delivery Date *</label>
                      <input type="date" required min={minDate} className="input w-full"
                        value={delivery_date} onChange={e => setDeliveryDate(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Time Slot *</label>
                      <select className="input w-full" value={delivery_slot} onChange={e => setDeliverySlot(e.target.value)}>
                        {TIME_SLOTS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Special Instructions</label>
                  <textarea className="input w-full h-20 resize-none" placeholder="Any special delivery instructions..."
                    value={notes} onChange={e => setNotes(e.target.value)} />
                </div>

                <button type="submit" className="btn-primary w-full justify-center py-3.5">
                  Continue to Payment <ChevronLeft className="rotate-180" size={18} />
                </button>
              </motion.form>
            ) : (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm">
                <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2 text-lg mb-5">
                  <CreditCard size={18} className="text-amber-500" /> Payment
                </h2>
                <Elements stripe={stripePromise}>
                  <CheckoutForm orderData={orderData} onSuccess={id => navigate(`/orders/${id}`)} />
                </Elements>
              </motion.div>
            )}
          </div>

          {/* Order summary sidebar */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-amber-100 dark:border-gray-800 shadow-sm h-fit">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Order Summary</h3>
            <div className="space-y-3 mb-4">
              {items.map(item => (
                <div key={item.id} className="flex gap-3">
                  <div className="w-12 h-12 rounded-lg bg-amber-50 dark:bg-gray-800 flex items-center justify-center text-xl flex-shrink-0">
                    {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover rounded-lg" /> : '🎂'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{item.name}</p>
                    <p className="text-xs text-gray-500">×{item.quantity}</p>
                  </div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">₹{(item.price * item.quantity).toLocaleString()}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-amber-100 dark:border-gray-700 pt-3 space-y-2 text-sm">
              <div className="flex justify-between text-gray-600 dark:text-gray-400"><span>Subtotal</span><span>₹{subtotal.toLocaleString()}</span></div>
              {discount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>−₹{discount}</span></div>}
              <div className="flex justify-between text-gray-600 dark:text-gray-400"><span>Delivery</span><span>{delivery === 0 ? 'FREE' : `₹${delivery}`}</span></div>
              <div className="flex justify-between font-bold text-gray-900 dark:text-white text-base border-t border-amber-100 dark:border-gray-700 pt-2">
                <span>Total</span><span className="text-amber-600 dark:text-amber-400">₹{grandTotal.toLocaleString()}</span>
              </div>
            </div>
            {step === 2 && (
              <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl text-xs text-amber-700 dark:text-amber-300">
                <p className="font-medium">📍 Delivering to:</p>
                <p className="mt-1">{address.line1}, {address.city} – {address.pincode}</p>
                <p className="mt-1">📅 {new Date(delivery_date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · {delivery_slot}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
