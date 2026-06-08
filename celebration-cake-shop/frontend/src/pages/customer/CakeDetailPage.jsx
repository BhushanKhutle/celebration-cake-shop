import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ShoppingCart, Heart, Star, ChevronLeft, Upload, MessageSquare,
  Weight, Palette, Cake, Check, Share2
} from 'lucide-react';
import api from '@utils/api';
import { addToCart } from '@store/slices/cartSlice';
import { LoadingSpinner, OrderStatusBadge } from '@components/ui';
import toast from 'react-hot-toast';

const FLAVOURS   = ['Vanilla', 'Chocolate', 'Red Velvet', 'Butterscotch', 'Strawberry', 'Pineapple', 'Black Forest', 'Mango'];
const WEIGHTS    = ['0.5 kg', '1 kg', '1.5 kg', '2 kg', '2.5 kg', '3 kg', '4 kg', '5 kg'];
const SHAPES     = ['Round', 'Square', 'Heart', 'Number', 'Tiered'];
const THEMES     = ['Floral', 'Cartoon', 'Elegant', 'Rustic', 'Modern', 'Vintage'];

function StarRating({ rating, onRate }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(s => (
        <button key={s} onClick={() => onRate?.(s)}
          onMouseEnter={() => onRate && setHover(s)} onMouseLeave={() => onRate && setHover(0)}
          className={`transition-colors ${(hover || rating) >= s ? 'text-amber-400' : 'text-gray-300'} ${onRate ? 'cursor-pointer hover:scale-110' : 'cursor-default'}`}>
          <Star size={onRate ? 20 : 16} fill="currentColor" />
        </button>
      ))}
    </div>
  );
}

export default function CakeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);

  const [cake, setCake]         = useState(null);
  const [reviews, setReviews]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [inWishlist, setInWishlist] = useState(false);
  const [activeTab, setActiveTab] = useState('description');

  const [customization, setCustomization] = useState({
    flavour: 'Vanilla', weight: '1 kg', shape: 'Round',
    theme: '', message: '', photo: null,
  });
  const [quantity, setQuantity] = useState(1);

  // Review form
  const [review, setReview]     = useState({ rating: 0, comment: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchCake = async () => {
      try {
        const [cakeRes, reviewRes] = await Promise.all([
          api.get(`/cakes/${id}`),
          api.get(`/cakes/${id}/reviews`),
        ]);
        setCake(cakeRes.data.data);
        setReviews(reviewRes.data.data || []);
        if (user) {
          try {
            const wishRes = await api.get(`/wishlist`);
            setInWishlist((wishRes.data.data || []).some(w => w.cakeId === parseInt(id)));
          } catch {}
        }
      } catch {
        toast.error('Cake not found');
        navigate('/catalog');
      } finally {
        setLoading(false);
      }
    };
    fetchCake();
  }, [id]);

  const handleAddToCart = () => {
    dispatch(addToCart({ ...cake, quantity, customization }));
    toast.success('Added to cart!');
  };

  const toggleWishlist = async () => {
    if (!user) return navigate('/login');
    try {
      if (inWishlist) {
        await api.delete(`/wishlist/${id}`);
        setInWishlist(false);
        toast.success('Removed from wishlist');
      } else {
        await api.post('/wishlist', { cakeId: id });
        setInWishlist(true);
        toast.success('Added to wishlist!');
      }
    } catch { toast.error('Failed to update wishlist'); }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) setCustomization(p => ({ ...p, photo: file }));
  };

  const submitReview = async () => {
    if (!user) return navigate('/login');
    if (review.rating === 0) return toast.error('Please select a rating');
    setSubmitting(true);
    try {
      const { data } = await api.post(`/cakes/${id}/reviews`, review);
      setReviews(prev => [data.data, ...prev]);
      setReview({ rating: 0, comment: '' });
      toast.success('Review submitted!');
    } catch { toast.error('Failed to submit review'); }
    finally { setSubmitting(false); }
  };

  // Price with weight multiplier
  const basePrice = cake?.price || 0;
  const weightMultipliers = { '0.5 kg': 0.5, '1 kg': 1, '1.5 kg': 1.4, '2 kg': 1.8, '2.5 kg': 2.2, '3 kg': 2.6, '4 kg': 3.3, '5 kg': 4 };
  const computedPrice = Math.round(basePrice * (weightMultipliers[customization.weight] || 1) * quantity);

  if (loading) return <div className="flex items-center justify-center min-h-screen"><LoadingSpinner size="lg" /></div>;
  if (!cake) return null;

  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back */}
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 mb-6 transition-colors">
          <ChevronLeft size={18} /> Back to Catalog
        </button>

        <div className="grid md:grid-cols-2 gap-10 mb-12">
          {/* Image */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <div className="relative aspect-square rounded-3xl overflow-hidden bg-gradient-to-br from-amber-100 to-rose-100 dark:from-gray-800 dark:to-gray-900 shadow-xl">
              {cake.imageUrl ? (
                <img src={cake.imageUrl} alt={cake.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-9xl">🎂</div>
              )}
              {cake.featured && (
                <span className="absolute top-4 left-4 badge-amber font-semibold">⭐ Featured</span>
              )}
            </div>
          </motion.div>

          {/* Details */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="badge-blue capitalize mb-2 inline-block">{cake.category}</span>
                  <h1 className="text-3xl md:text-4xl font-bold font-playfair text-gray-900 dark:text-white">{cake.name}</h1>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => { navigator.share?.({ title: cake.name, url: window.location.href }); }}
                    className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <Share2 size={18} />
                  </button>
                  <button onClick={toggleWishlist}
                    className={`p-2 rounded-xl border transition-colors ${inWishlist ? 'bg-rose-50 border-rose-200 text-rose-500' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-500'}`}>
                    <Heart size={18} fill={inWishlist ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 mt-3">
                <StarRating rating={Math.round(cake.averageRating || 0)} />
                <span className="text-sm text-gray-500">({cake.reviewCount || 0} reviews)</span>
              </div>
            </div>

            <div className="text-4xl font-bold text-amber-600 dark:text-amber-400">
              ₹{computedPrice.toLocaleString()}
              {quantity > 1 && <span className="text-lg text-gray-400 ml-2">({quantity} × ₹{Math.round(basePrice * (weightMultipliers[customization.weight] || 1)).toLocaleString()})</span>}
            </div>

            {/* Customisation */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-amber-100 dark:border-gray-800 space-y-4">
              <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Palette size={16} className="text-amber-500" /> Customise Your Cake
              </h3>

              {/* Flavour */}
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-2">Flavour</label>
                <div className="flex flex-wrap gap-2">
                  {FLAVOURS.map(f => (
                    <button key={f} onClick={() => setCustomization(p => ({ ...p, flavour: f }))}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${customization.flavour === f ? 'bg-amber-500 text-white' : 'bg-amber-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-amber-100 dark:hover:bg-gray-700'}`}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Weight */}
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-2">Weight</label>
                <div className="flex flex-wrap gap-2">
                  {WEIGHTS.map(w => (
                    <button key={w} onClick={() => setCustomization(p => ({ ...p, weight: w }))}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${customization.weight === w ? 'bg-amber-500 text-white' : 'bg-amber-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-amber-100 dark:hover:bg-gray-700'}`}>
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              {/* Shape */}
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-2">Shape</label>
                <div className="flex flex-wrap gap-2">
                  {SHAPES.map(s => (
                    <button key={s} onClick={() => setCustomization(p => ({ ...p, shape: s }))}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${customization.shape === s ? 'bg-amber-500 text-white' : 'bg-amber-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-amber-100 dark:hover:bg-gray-700'}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message */}
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-2">
                  <MessageSquare size={14} className="inline mr-1" /> Cake Message
                </label>
                <input type="text" placeholder="e.g. Happy Birthday Sarah!" maxLength={50}
                  value={customization.message} onChange={e => setCustomization(p => ({ ...p, message: e.target.value }))}
                  className="input w-full" />
              </div>

              {/* Photo upload */}
              <div>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-2">
                  <Upload size={14} className="inline mr-1" /> Upload Design Photo
                </label>
                <label className="flex items-center gap-3 p-3 border-2 border-dashed border-amber-200 dark:border-gray-700 rounded-xl cursor-pointer hover:bg-amber-50 dark:hover:bg-gray-800 transition-colors">
                  <Upload size={16} className="text-amber-500" />
                  <span className="text-sm text-gray-500">
                    {customization.photo ? customization.photo.name : 'Click to upload (PNG, JPG)'}
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                </label>
              </div>
            </div>

            {/* Quantity & Add to Cart */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-white dark:bg-gray-800 rounded-xl border border-amber-100 dark:border-gray-700 p-1">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="w-9 h-9 rounded-lg hover:bg-amber-50 dark:hover:bg-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-300 font-bold transition-colors">−</button>
                <span className="w-8 text-center font-semibold text-gray-900 dark:text-white">{quantity}</span>
                <button onClick={() => setQuantity(q => q + 1)}
                  className="w-9 h-9 rounded-lg hover:bg-amber-50 dark:hover:bg-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-300 font-bold transition-colors">+</button>
              </div>
              <button onClick={handleAddToCart} className="flex-1 btn-primary justify-center">
                <ShoppingCart size={18} /> Add to Cart — ₹{computedPrice.toLocaleString()}
              </button>
            </div>
          </motion.div>
        </div>

        {/* Tabs */}
        <div className="border-b border-amber-100 dark:border-gray-800 mb-8">
          <div className="flex gap-1">
            {['description', 'reviews'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 font-medium capitalize transition-all border-b-2 ${activeTab === tab ? 'border-amber-500 text-amber-600 dark:text-amber-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                {tab} {tab === 'reviews' && `(${reviews.length})`}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'description' ? (
          <div className="prose dark:prose-invert max-w-none">
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-lg">{cake.description || 'A delicious artisan cake crafted with the finest ingredients, perfect for any celebration.'}</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Write review */}
            {user && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Write a Review</h3>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-sm text-gray-500">Your rating:</span>
                  <StarRating rating={review.rating} onRate={r => setReview(p => ({ ...p, rating: r }))} />
                </div>
                <textarea placeholder="Share your experience..."
                  value={review.comment} onChange={e => setReview(p => ({ ...p, comment: e.target.value }))}
                  className="input w-full h-24 resize-none mb-3" />
                <button onClick={submitReview} disabled={submitting} className="btn-primary">
                  {submitting ? <LoadingSpinner size="sm" /> : 'Submit Review'}
                </button>
              </div>
            )}

            {/* Reviews list */}
            {reviews.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Star size={40} className="mx-auto mb-3 opacity-30" />
                <p>No reviews yet. Be the first to review!</p>
              </div>
            ) : reviews.map(r => (
              <div key={r.id} className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-amber-100 dark:border-gray-800">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center text-white font-bold text-sm">
                      {r.User?.name?.[0] || 'U'}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm">{r.User?.name || 'Customer'}</p>
                      <StarRating rating={r.rating} />
                    </div>
                  </div>
                  <span className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
