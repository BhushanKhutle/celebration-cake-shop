import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Heart, Star, Search, ChevronRight, Cake, Sparkles, Truck, Shield, Award } from 'lucide-react';
import api from '@utils/api';
import { addToCart } from '@store/slices/cartSlice';
import { CakeCard, LoadingSpinner, SkeletonCard } from '@components/ui';
import toast from 'react-hot-toast';

const CATEGORIES = [
  { id: 'birthday',     label: 'Birthday',     emoji: '🎂', color: 'from-pink-400 to-rose-500' },
  { id: 'wedding',      label: 'Wedding',       emoji: '💒', color: 'from-amber-300 to-yellow-500' },
  { id: 'anniversary',  label: 'Anniversary',   emoji: '💕', color: 'from-purple-400 to-pink-500' },
  { id: 'kids',         label: 'Kids',          emoji: '🎈', color: 'from-blue-400 to-cyan-500' },
  { id: 'custom',       label: 'Custom',        emoji: '✨', color: 'from-green-400 to-teal-500' },
  { id: 'cupcakes',     label: 'Cupcakes',      emoji: '🧁', color: 'from-orange-400 to-amber-500' },
];

const HERO_SLIDES = [
  {
    title: 'Baked with Love,',
    subtitle: 'Delivered with Joy',
    desc: 'Artisan cakes crafted for every celebration. Order fresh, delivered to your door.',
    bg: 'from-amber-900 via-rose-900 to-amber-950',
    cta: 'Order Now',
    image: '🎂',
  },
  {
    title: 'Custom Cakes',
    subtitle: 'Your Vision, Our Craft',
    desc: 'Design your dream cake with personalised flavours, shapes, and messages.',
    bg: 'from-purple-900 via-pink-900 to-rose-950',
    cta: 'Customise',
    image: '✨',
  },
  {
    title: 'Wedding Specials',
    subtitle: 'For Your Perfect Day',
    desc: 'Elegant multi-tier wedding cakes that make your big day unforgettable.',
    bg: 'from-amber-900 via-yellow-900 to-amber-950',
    cta: 'Explore',
    image: '💒',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);

  const [featuredCakes, setFeaturedCakes] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [heroIdx, setHeroIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchData();
    const timer = setInterval(() => setHeroIdx(i => (i + 1) % HERO_SLIDES.length), 5000);
    return () => clearInterval(timer);
  }, []);

  const fetchData = async () => {
    try {
      const [featuredRes, recRes] = await Promise.allSettled([
        api.get('/cakes?featured=true&limit=8'),
        user ? api.get('/cakes/recommendations') : Promise.resolve({ data: { data: [] } }),
      ]);
      if (featuredRes.status === 'fulfilled') setFeaturedCakes(featuredRes.value.data.data || []);
      if (recRes.status === 'fulfilled')      setRecommendations(recRes.value.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (cake) => {
    dispatch(addToCart({ ...cake, quantity: 1 }));
    toast.success(`${cake.name} added to cart!`);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/catalog?search=${encodeURIComponent(searchQuery)}`);
  };

  const slide = HERO_SLIDES[heroIdx];

  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950">
      {/* ── Hero ── */}
      <section className={`relative min-h-[90vh] bg-gradient-to-br ${slide.bg} flex items-center overflow-hidden`}>
        {/* Decorative blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div key={i} className="absolute rounded-full bg-white/5"
              style={{ width: 200 + i * 80, height: 200 + i * 80, left: `${(i * 17) % 100}%`, top: `${(i * 23) % 100}%` }}
              animate={{ scale: [1, 1.2, 1], opacity: [0.05, 0.1, 0.05] }}
              transition={{ duration: 4 + i, repeat: Infinity, delay: i * 0.5 }} />
          ))}
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid md:grid-cols-2 gap-12 items-center">
          <AnimatePresence mode="wait">
            <motion.div key={heroIdx}
              initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.6 }}>
              <motion.span className="inline-flex items-center gap-2 bg-white/10 text-amber-200 text-sm font-medium px-4 py-2 rounded-full mb-6"
                initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                <Sparkles size={14} /> Premium Artisan Bakery
              </motion.span>
              <h1 className="text-5xl md:text-7xl font-bold text-white font-playfair leading-tight">
                {slide.title}<br />
                <span className="text-amber-300">{slide.subtitle}</span>
              </h1>
              <p className="mt-6 text-lg text-amber-100/80 max-w-md">{slide.desc}</p>

              {/* Search bar */}
              <form onSubmit={handleSearch} className="mt-8 flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input type="text" placeholder="Search cakes..."
                    value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-4 py-4 rounded-2xl bg-white/90 dark:bg-gray-800/90 backdrop-blur text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-400 shadow-lg" />
                </div>
                <button type="submit" className="px-6 py-4 bg-amber-500 hover:bg-amber-400 text-white font-semibold rounded-2xl shadow-lg transition-all active:scale-95">
                  Search
                </button>
              </form>

              <div className="mt-8 flex gap-4">
                <Link to="/catalog" className="btn-primary">
                  {slide.cta} <ChevronRight size={16} />
                </Link>
                <Link to="/catalog?category=custom" className="btn-ghost text-white border-white/30 hover:bg-white/10">
                  Customise Cake
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Hero emoji illustration */}
          <AnimatePresence mode="wait">
            <motion.div key={heroIdx} className="hidden md:flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.1 }}
              transition={{ duration: 0.6 }}>
              <motion.div className="text-[180px] drop-shadow-2xl select-none"
                animate={{ y: [0, -20, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
                {slide.image}
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Slide dots */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2">
          {HERO_SLIDES.map((_, i) => (
            <button key={i} onClick={() => setHeroIdx(i)}
              className={`w-2 h-2 rounded-full transition-all ${i === heroIdx ? 'bg-amber-400 w-6' : 'bg-white/40'}`} />
          ))}
        </div>
      </section>

      {/* ── Trust badges ── */}
      <section className="bg-white dark:bg-gray-900 border-b border-amber-100 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Cake,    label: 'Fresh Daily',       sub: 'Baked every morning' },
            { icon: Truck,   label: 'Fast Delivery',     sub: 'Same-day available' },
            { icon: Shield,  label: 'Secure Payments',   sub: 'Stripe protected' },
            { icon: Award,   label: '5★ Rated',          sub: '10,000+ happy customers' },
          ].map(({ icon: Icon, label, sub }) => (
            <div key={label} className="flex items-center gap-3 p-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-xl">
                <Icon className="text-amber-600 dark:text-amber-400" size={20} />
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white text-sm">{label}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Categories ── */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold font-playfair text-gray-900 dark:text-white">Shop by Category</h2>
          <p className="mt-2 text-gray-500 dark:text-gray-400">Find the perfect cake for every occasion</p>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
          {CATEGORIES.map((cat, i) => (
            <motion.div key={cat.id}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Link to={`/catalog?category=${cat.id}`}
                className="group flex flex-col items-center gap-3 p-4 bg-white dark:bg-gray-900 rounded-2xl shadow-sm hover:shadow-md transition-all hover:-translate-y-1 border border-amber-100 dark:border-gray-800">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${cat.color} flex items-center justify-center text-2xl shadow-cake`}>
                  {cat.emoji}
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  {cat.label}
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Featured Cakes ── */}
      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold font-playfair text-gray-900 dark:text-white">Featured Cakes</h2>
            <p className="mt-1 text-gray-500 dark:text-gray-400">Handpicked favourites by our bakers</p>
          </div>
          <Link to="/catalog" className="hidden md:flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium hover:underline">
            View All <ChevronRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : featuredCakes.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Cake size={48} className="mx-auto mb-3 opacity-30" />
            <p>No featured cakes yet. Check back soon!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredCakes.map((cake, i) => (
              <motion.div key={cake.id}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <CakeCard cake={cake} onAddToCart={() => handleAddToCart(cake)} />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* ── AI Recommendations ── */}
      {user && recommendations.length > 0 && (
        <section className="bg-gradient-to-br from-amber-50 to-rose-50 dark:from-gray-900 dark:to-gray-800 py-16">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center gap-3 mb-8">
              <Sparkles className="text-amber-500" size={28} />
              <div>
                <h2 className="text-3xl font-bold font-playfair text-gray-900 dark:text-white">Recommended for You</h2>
                <p className="text-gray-500 dark:text-gray-400">Based on your order history</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recommendations.slice(0, 4).map((cake, i) => (
                <motion.div key={cake.id}
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}>
                  <CakeCard cake={cake} onAddToCart={() => handleAddToCart(cake)} />
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── CTA Banner ── */}
      <section className="bg-gradient-to-r from-amber-500 to-rose-500 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="text-3xl md:text-4xl font-bold font-playfair text-white mb-4">
              Planning a Special Celebration?
            </h2>
            <p className="text-amber-100 text-lg mb-8">
              Order your custom cake today and make every moment unforgettable.
            </p>
            <Link to="/catalog?category=custom"
              className="inline-flex items-center gap-2 bg-white text-amber-600 font-bold px-8 py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5 active:scale-95">
              <Sparkles size={18} /> Design Your Cake
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
