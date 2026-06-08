// WishlistPage.jsx
import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, ShoppingCart } from 'lucide-react';
import api from '@utils/api';
import { addToCart } from '@store/slices/cartSlice';
import { CakeCard, LoadingSpinner, EmptyState } from '@components/ui';
import toast from 'react-hot-toast';

export function WishlistPage() {
  const dispatch = useDispatch();
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/wishlist').then(({ data }) => setItems(data.data || []))
      .catch(() => toast.error('Failed to load wishlist'))
      .finally(() => setLoading(false));
  }, []);

  const removeFromWishlist = async (cakeId) => {
    try {
      await api.delete(`/wishlist/${cakeId}`);
      setItems(prev => prev.filter(i => i.cakeId !== cakeId));
      toast.success('Removed from wishlist');
    } catch { toast.error('Failed to remove'); }
  };

  const addItemToCart = (cake) => {
    dispatch(addToCart({ ...cake, quantity: 1 }));
    toast.success('Added to cart!');
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold font-playfair text-gray-900 dark:text-white mb-8 flex items-center gap-3">
          <Heart className="text-rose-500" size={28} fill="currentColor" /> My Wishlist
        </h1>
        {items.length === 0 ? (
          <EmptyState icon={Heart} title="Your wishlist is empty"
            message="Save cakes you love for later!"
            action={{ label: 'Browse Cakes', onClick: () => window.location.href = '/catalog' }} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <AnimatePresence>
              {items.map((item, i) => (
                <motion.div key={item.id}
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: i * 0.04 }}>
                  <CakeCard cake={item.Cake} onAddToCart={() => addItemToCart(item.Cake)}
                    extraAction={
                      <button onClick={() => removeFromWishlist(item.cakeId)}
                        className="absolute top-3 right-3 p-1.5 bg-white/90 rounded-full text-rose-500 hover:bg-rose-50 transition-colors">
                        <Heart size={16} fill="currentColor" />
                      </button>
                    } />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

export default WishlistPage;
