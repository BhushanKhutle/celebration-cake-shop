/**
 * Reusable UI Components
 */
import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingCart, Star, Package } from 'lucide-react';

// ─── CakeCard ─────────────────────────────────────────────────────────────────
export function CakeCard({ cake, onAddToCart, onWishlist, isWishlisted }) {
  const pricePerKg = (cake.price || 0).toFixed(0);
  const rating = parseFloat(cake.avgRating || 4.5).toFixed(1);

  return (
    <motion.div
      whileHover={{ y: -4, boxShadow: '0 12px 40px rgba(0,0,0,0.12)' }}
      transition={{ duration: 0.2 }}
      className="card group"
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-amber-50">
        <img
          src={cake.images?.[0] || `https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400`}
          alt={cake.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {cake.isFeatured && (
          <span className="absolute top-2 left-2 badge-amber text-xs">⭐ Featured</span>
        )}
        {!cake.isAvailable && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="text-white font-semibold bg-black/60 px-3 py-1 rounded-full text-sm">Unavailable</span>
          </div>
        )}
        <button
          onClick={(e) => { e.preventDefault(); onWishlist?.(cake); }}
          className={`absolute top-2 right-2 p-2 rounded-full transition-all ${
            isWishlisted ? 'bg-rose-500 text-white' : 'bg-white/80 text-gray-500 hover:bg-rose-50 hover:text-rose-500'
          }`}
        >
          <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
        {cake.customizable && (
          <span className="absolute bottom-2 left-2 badge-blue text-xs">Customizable</span>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <span className="badge-amber text-xs mb-2 inline-block">{cake.category}</span>
        <h3 className="font-display font-semibold text-gray-900 dark:text-white mb-1 leading-tight line-clamp-2">
          {cake.name}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">{cake.description}</p>

        {/* Rating */}
        {cake.reviewCount > 0 && (
          <div className="flex items-center gap-1 mb-3">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            <span className="text-sm font-medium">{rating}</span>
            <span className="text-xs text-gray-400">({cake.reviewCount} reviews)</span>
          </div>
        )}

        {/* Flavors */}
        <div className="flex flex-wrap gap-1 mb-3">
          {(cake.flavors || []).slice(0, 3).map(f => (
            <span key={f} className="text-xs px-2 py-0.5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 rounded-full">{f}</span>
          ))}
        </div>

        {/* Price + CTA */}
        <div className="flex items-center justify-between mt-auto">
          <div>
            <span className="text-xl font-bold text-amber-700 dark:text-amber-400">₹{pricePerKg}</span>
            <span className="text-xs text-gray-400">/kg</span>
          </div>
          <div className="flex gap-2">
            <Link
              to={`/cakes/${cake.id}`}
              className="px-3 py-1.5 text-sm font-medium border border-amber-300 text-amber-700 rounded-lg hover:bg-amber-50 transition-colors"
            >
              View
            </Link>
            <button
              onClick={() => onAddToCart?.(cake)}
              disabled={!cake.isAvailable}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── StatCard ─────────────────────────────────────────────────────────────────
export function StatCard({ label, value, icon: Icon, color = 'amber', trend, subtitle }) {
  const colorMap = {
    amber: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    rose: 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400',
    purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
  };

  return (
    <div className="stat-card">
      <div className={`p-3 rounded-xl ${colorMap[color]}`}>
        {Icon && <Icon className="w-6 h-6" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
        {trend !== undefined && (
          <p className={`text-xs font-medium mt-1 ${trend >= 0 ? 'text-green-600' : 'text-red-500'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs last period
          </p>
        )}
      </div>
    </div>
  );
}

// ─── OrderStatusBadge ─────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  pending:          { label: 'Pending',          class: 'badge-gray',   icon: '⏳' },
  confirmed:        { label: 'Confirmed',         class: 'badge-blue',   icon: '✅' },
  preparing:        { label: 'Preparing',         class: 'badge-amber',  icon: '👨‍🍳' },
  baking:           { label: 'Baking',            class: 'badge-amber',  icon: '🔥' },
  ready:            { label: 'Ready',             class: 'badge-green',  icon: '✨' },
  out_for_delivery: { label: 'Out for Delivery',  class: 'badge-blue',   icon: '🚗' },
  delivered:        { label: 'Delivered',         class: 'badge-green',  icon: '🎉' },
  cancelled:        { label: 'Cancelled',         class: 'badge-red',    icon: '❌' }
};

export function OrderStatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || { label: status, class: 'badge-gray', icon: '•' };
  return (
    <span className={`${cfg.class} text-xs`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

// ─── LoadingSpinner ───────────────────────────────────────────────────────────
export function LoadingSpinner({ size = 'md', text }) {
  const sizes = { sm: 'w-5 h-5', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      <div className={`${sizes[size]} border-3 border-amber-200 border-t-amber-600 rounded-full animate-spin`}
        style={{ borderWidth: size === 'sm' ? 2 : 3 }}
      />
      {text && <p className="text-sm text-gray-500 dark:text-gray-400">{text}</p>}
    </div>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────
export function EmptyState({ icon: Icon = Package, title, description, action }) {
  return (
    <div className="text-center py-16 px-4">
      <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <Icon className="w-8 h-8 text-amber-500" />
      </div>
      <h3 className="font-display text-xl font-semibold text-gray-800 dark:text-white mb-2">{title}</h3>
      {description && <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm mx-auto">{description}</p>}
      {action}
    </div>
  );
}

// ─── SkeletonCard ─────────────────────────────────────────────────────────────
export function SkeletonCard() {
  return (
    <div className="card animate-pulse">
      <div className="aspect-square bg-gray-200 dark:bg-gray-700" />
      <div className="p-4 space-y-3">
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full" />
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-5/6" />
        <div className="flex justify-between items-center pt-2">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-16" />
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-20" />
        </div>
      </div>
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  if (!isOpen) return null;
  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
        className={`${sizes[size]} w-full card max-h-[90vh] flex flex-col`}
        onClick={e => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
            <h2 className="font-display text-lg font-semibold">{title}</h2>
            <button onClick={onClose} className="btn-ghost p-1">✕</button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </motion.div>
    </div>
  );
}
