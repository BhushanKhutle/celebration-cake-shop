import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { ShoppingCart, Search, ChevronRight, Star, Truck, Award, Clock, Phone } from 'lucide-react';
import api from '@utils/api';
import { addToCart } from '@store/slices/cartSlice';
import toast from 'react-hot-toast';

const CATEGORIES = [
  { id: 'birthday',    label: 'Birthday',    emoji: '🎂', bg: '#FFF0F3' },
  { id: 'wedding',     label: 'Wedding',     emoji: '💒', bg: '#FFFBF0' },
  { id: 'anniversary', label: 'Anniversary', emoji: '💕', bg: '#F5F0FF' },
  { id: 'kids',        label: 'Kids',        emoji: '🎈', bg: '#F0F8FF' },
  { id: 'cupcakes',    label: 'Cupcakes',    emoji: '🧁', bg: '#FFF5F0' },
  { id: 'custom',      label: 'Custom',      emoji: '✨', bg: '#F0FFF4' },
];

export default function HomePage() {
  const navigate  = useNavigate();
  const dispatch  = useDispatch();
  const [cakes, setCakes]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');

  useEffect(() => {
    api.get('/cakes?featured=true&limit=8')
      .then(r => setCakes(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) navigate(`/catalog?search=${encodeURIComponent(search)}`);
  };

  const handleAdd = (cake) => {
    dispatch(addToCart({ ...cake, quantity: 1 }));
    toast.success(`${cake.name} added!`);
  };

  return (
    <div style={{ fontFamily: "'Cormorant Garamond', 'Georgia', serif", background: '#FAFAF8' }}>

      {/* ── HERO ── */}
      <section style={{
        background: 'linear-gradient(135deg, #1a0a00 0%, #3d1a08 50%, #1a0a00 100%)',
        minHeight: '92vh', display: 'flex', alignItems: 'center', position: 'relative', overflow: 'hidden'
      }}>
        {/* Decorative circles */}
        <div style={{ position: 'absolute', top: '-100px', right: '-100px', width: '500px', height: '500px', borderRadius: '50%', background: 'rgba(212,165,116,0.08)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '-150px', left: '-150px', width: '600px', height: '600px', borderRadius: '50%', background: 'rgba(212,165,116,0.05)', pointerEvents: 'none' }} />

        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '80px', alignItems: 'center', width: '100%' }}>
          <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}>
            <p style={{ color: '#D4A574', letterSpacing: '4px', fontSize: '13px', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', marginBottom: '20px' }}>
              ✦ Premium Artisan Bakery ✦
            </p>
            <h1 style={{ fontSize: 'clamp(42px, 6vw, 80px)', fontWeight: '400', color: '#FDFCFB', lineHeight: '1.1', marginBottom: '24px' }}>
              Crafted for<br />
              <span style={{ color: '#D4A574', fontStyle: 'italic' }}>Every Occasion</span>
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '18px', lineHeight: '1.7', marginBottom: '40px', fontFamily: 'Inter, sans-serif', fontWeight: '300', maxWidth: '420px' }}>
              Handcrafted cakes made with finest ingredients, delivered fresh to your doorstep across the city.
            </p>

            {/* Search */}
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '12px', marginBottom: '40px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
                <input type="text" placeholder="Search cakes, flavours..."
                  value={search} onChange={e => setSearch(e.target.value)}
                  style={{ width: '100%', padding: '16px 16px 16px 48px', borderRadius: '4px', border: 'none', fontSize: '15px', fontFamily: 'Inter, sans-serif', outline: 'none', boxSizing: 'border-box', background: 'rgba(255,255,255,0.95)' }} />
              </div>
              <button type="submit" style={{ padding: '16px 28px', background: '#D4A574', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '15px', fontFamily: 'Inter, sans-serif', cursor: 'pointer', whiteSpace: 'nowrap', fontWeight: '500' }}>
                Search
              </button>
            </form>

            <div style={{ display: 'flex', gap: '16px' }}>
              <Link to="/catalog" style={{ padding: '14px 32px', background: '#D4A574', color: '#fff', textDecoration: 'none', borderRadius: '4px', fontSize: '14px', fontFamily: 'Inter, sans-serif', fontWeight: '500', letterSpacing: '1px', textTransform: 'uppercase' }}>
                Order Now
              </Link>
              <Link to="/catalog?category=custom" style={{ padding: '14px 32px', border: '1px solid rgba(212,165,116,0.5)', color: '#D4A574', textDecoration: 'none', borderRadius: '4px', fontSize: '14px', fontFamily: 'Inter, sans-serif', fontWeight: '500', letterSpacing: '1px', textTransform: 'uppercase' }}>
                Custom Cake
              </Link>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }}
            style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div style={{ fontSize: '180px', filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.4))' }}>🎂</div>
          </motion.div>
        </div>
      </section>

      {/* ── TRUST STRIP ── */}
      <section style={{ background: '#2C1810', padding: '20px 24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'center', gap: '60px', flexWrap: 'wrap' }}>
          {[
            { icon: '🎂', text: 'Baked Fresh Daily' },
            { icon: '🚚', text: 'Same Day Delivery' },
            { icon: '⭐', text: '10,000+ Happy Customers' },
            { icon: '🔒', text: 'Secure Payments' },
          ].map(item => (
            <div key={item.text} style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#D4A574', fontFamily: 'Inter, sans-serif', fontSize: '13px', letterSpacing: '1px' }}>
              <span style={{ fontSize: '18px' }}>{item.icon}</span>
              <span style={{ textTransform: 'uppercase' }}>{item.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── CATEGORIES ── */}
      <section style={{ padding: '80px 24px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '50px' }}>
          <p style={{ color: '#D4A574', letterSpacing: '3px', fontSize: '12px', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', marginBottom: '12px' }}>Browse By Occasion</p>
          <h2 style={{ fontSize: '42px', fontWeight: '400', color: '#1a0a00', margin: 0 }}>Find Your Perfect Cake</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '16px' }}>
          {CATEGORIES.map((cat, i) => (
            <motion.div key={cat.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
              <Link to={`/catalog?category=${cat.id}`} style={{ textDecoration: 'none', display: 'block' }}>
                <div style={{ background: cat.bg, borderRadius: '8px', padding: '28px 16px', textAlign: 'center', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer', border: '1px solid rgba(0,0,0,0.06)' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 30px rgba(0,0,0,0.1)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}>
                  <div style={{ fontSize: '36px', marginBottom: '10px' }}>{cat.emoji}</div>
                  <p style={{ color: '#3d1a08', fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: '500', margin: 0, letterSpacing: '0.5px' }}>{cat.label}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── FEATURED CAKES ── */}
      <section style={{ padding: '0 24px 80px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
          <div>
            <p style={{ color: '#D4A574', letterSpacing: '3px', fontSize: '12px', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', marginBottom: '8px' }}>Handpicked For You</p>
            <h2 style={{ fontSize: '42px', fontWeight: '400', color: '#1a0a00', margin: 0 }}>Featured Cakes</h2>
          </div>
          <Link to="/catalog" style={{ color: '#D4A574', textDecoration: 'none', fontFamily: 'Inter, sans-serif', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '4px', letterSpacing: '1px', textTransform: 'uppercase' }}>
            View All <ChevronRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} style={{ background: '#F5F5F5', borderRadius: '8px', height: '360px', animation: 'pulse 1.5s infinite' }} />
            ))}
          </div>
        ) : cakes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#999', fontFamily: 'Inter, sans-serif' }}>
            <div style={{ fontSize: '60px', marginBottom: '16px' }}>🎂</div>
            <p>No cakes available yet. Check back soon!</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '24px' }}>
            {cakes.map((cake, i) => (
              <motion.div key={cake.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <div style={{ background: '#fff', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.08)', transition: 'transform 0.2s, box-shadow 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 16px 40px rgba(0,0,0,0.12)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}>
                  
                  <Link to={`/cakes/${cake.id}`} style={{ textDecoration: 'none' }}>
                    <div style={{ height: '220px', background: 'linear-gradient(135deg, #FFF5EE, #FFE4CC)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                      {cake.imageUrl
                        ? <img src={cake.imageUrl} alt={cake.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <span style={{ fontSize: '80px' }}>🎂</span>}
                      {cake.featured && (
                        <span style={{ position: 'absolute', top: '12px', left: '12px', background: '#D4A574', color: '#fff', fontSize: '11px', padding: '4px 10px', borderRadius: '2px', fontFamily: 'Inter, sans-serif', letterSpacing: '1px', textTransform: 'uppercase' }}>Featured</span>
                      )}
                    </div>
                    <div style={{ padding: '20px' }}>
                      <p style={{ color: '#D4A574', fontSize: '11px', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '6px' }}>{cake.category}</p>
                      <h3 style={{ fontSize: '20px', fontWeight: '400', color: '#1a0a00', margin: '0 0 8px' }}>{cake.name}</h3>
                      <p style={{ color: '#888', fontSize: '13px', fontFamily: 'Inter, sans-serif', margin: '0 0 16px', lineHeight: '1.5' }}>{cake.description?.slice(0, 60)}...</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
                        {[...Array(5)].map((_, s) => (
                          <Star key={s} size={12} fill={s < Math.round(cake.averageRating || 4) ? '#D4A574' : 'none'} color="#D4A574" />
                        ))}
                        <span style={{ fontSize: '12px', color: '#999', fontFamily: 'Inter, sans-serif' }}>({cake.reviewCount || 0})</span>
                      </div>
                      <p style={{ fontSize: '22px', fontWeight: '600', color: '#1a0a00', margin: 0, fontFamily: 'Inter, sans-serif' }}>
                        ₹{parseFloat(cake.basePrice || cake.price || 0).toLocaleString()}
                        <span style={{ fontSize: '12px', color: '#999', fontWeight: '400' }}> /kg</span>
                      </p>
                    </div>
                  </Link>
                  <div style={{ padding: '0 20px 20px' }}>
                    <button onClick={() => handleAdd(cake)} style={{ width: '100%', padding: '12px', background: '#1a0a00', color: '#D4A574', border: 'none', borderRadius: '4px', fontSize: '13px', fontFamily: 'Inter, sans-serif', cursor: 'pointer', letterSpacing: '1.5px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'background 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#D4A574'}
                      onMouseLeave={e => e.currentTarget.style.background = '#1a0a00'}
                      onMouseEnter={e => { e.currentTarget.style.background = '#D4A574'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = '#1a0a00'; e.currentTarget.style.color = '#D4A574'; }}>
                      <ShoppingCart size={14} /> Add to Cart
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* ── WHY US ── */}
      <section style={{ background: '#1a0a00', padding: '80px 24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <p style={{ color: '#D4A574', letterSpacing: '3px', fontSize: '12px', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', marginBottom: '12px' }}>Why Choose Us</p>
          <h2 style={{ fontSize: '42px', fontWeight: '400', color: '#FDFCFB', marginBottom: '60px' }}>The Celebration Difference</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '40px' }}>
            {[
              { icon: '👨‍🍳', title: 'Master Bakers', desc: 'Over 15 years of artisan baking experience' },
              { icon: '🌿', title: 'Fresh Ingredients', desc: 'Sourced daily from trusted local suppliers' },
              { icon: '🚚', title: 'On-Time Delivery', desc: 'Temperature-controlled delivery to your door' },
              { icon: '✨', title: 'Custom Designs', desc: 'Every cake crafted to your unique vision' },
            ].map(item => (
              <div key={item.title} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '40px', marginBottom: '16px' }}>{item.icon}</div>
                <h3 style={{ color: '#D4A574', fontSize: '20px', fontWeight: '400', marginBottom: '10px' }}>{item.title}</h3>
                <p style={{ color: 'rgba(255,255,255,0.55)', fontFamily: 'Inter, sans-serif', fontSize: '14px', lineHeight: '1.7', margin: 0 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ padding: '80px 24px', background: '#FAFAF8', textAlign: 'center' }}>
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <p style={{ color: '#D4A574', letterSpacing: '3px', fontSize: '12px', fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', marginBottom: '16px' }}>Special Occasions</p>
          <h2 style={{ fontSize: '48px', fontWeight: '400', color: '#1a0a00', marginBottom: '20px' }}>Planning a Celebration?</h2>
          <p style={{ color: '#666', fontFamily: 'Inter, sans-serif', fontSize: '17px', marginBottom: '40px', maxWidth: '500px', margin: '0 auto 40px' }}>
            Let us create something truly unforgettable for your special day.
          </p>
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
            <Link to="/catalog?category=custom" style={{ padding: '16px 40px', background: '#1a0a00', color: '#D4A574', textDecoration: 'none', borderRadius: '4px', fontFamily: 'Inter, sans-serif', fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase' }}>
              Design Your Cake
            </Link>
            <a href="tel:+919999999999" style={{ padding: '16px 40px', border: '1px solid #1a0a00', color: '#1a0a00', textDecoration: 'none', borderRadius: '4px', fontFamily: 'Inter, sans-serif', fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Phone size={14} /> Call Us
            </a>
          </div>
        </motion.div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{ background: '#0d0500', padding: '40px 24px', textAlign: 'center' }}>
        <p style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'Inter, sans-serif', fontSize: '13px', margin: 0 }}>
          © 2024 Celebration Cake Shop · Crafted with ❤️ · All rights reserved
        </p>
      </footer>
    </div>
  );
}
