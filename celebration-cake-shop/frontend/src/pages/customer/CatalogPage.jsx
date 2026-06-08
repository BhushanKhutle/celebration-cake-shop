import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, SlidersHorizontal, X, ChevronLeft, ChevronRight, Cake } from 'lucide-react';
import api from '@utils/api';
import { addToCart } from '@store/slices/cartSlice';
import { CakeCard, SkeletonCard, EmptyState } from '@components/ui';
import toast from 'react-hot-toast';

const CATEGORIES = ['all', 'birthday', 'wedding', 'anniversary', 'kids', 'custom', 'cupcakes'];
const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest First' },
  { value: 'price:asc',      label: 'Price: Low to High' },
  { value: 'price:desc',     label: 'Price: High to Low' },
  { value: 'rating:desc',    label: 'Top Rated' },
  { value: 'name:asc',       label: 'Name A–Z' },
];

export default function CatalogPage() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();

  const [cakes, setCakes]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search:   searchParams.get('search')   || '',
    category: searchParams.get('category') || 'all',
    sort:     'createdAt:desc',
    minPrice: '',
    maxPrice: '',
    page:     1,
    limit:    12,
  });

  const fetchCakes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.search)             params.set('search', filters.search);
      if (filters.category !== 'all') params.set('category', filters.category);
      if (filters.sort) {
        const [sortBy, sortOrder] = filters.sort.split(':');
        params.set('sortBy', sortBy);
        params.set('sortOrder', sortOrder);
      }
      if (filters.minPrice) params.set('minPrice', filters.minPrice);
      if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
      params.set('page', filters.page);
      params.set('limit', filters.limit);

      const { data } = await api.get(`/cakes?${params}`);
      setCakes(data.data || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.total || 0);
    } catch (err) {
      toast.error('Failed to load cakes');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchCakes(); }, [fetchCakes]);

  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: key !== 'page' ? 1 : value }));
  };

  const handleAddToCart = (cake) => {
    dispatch(addToCart({ ...cake, quantity: 1 }));
    toast.success(`${cake.name} added to cart!`);
  };

  const resetFilters = () => setFilters({ search: '', category: 'all', sort: 'createdAt:desc', minPrice: '', maxPrice: '', page: 1, limit: 12 });

  const activeFilterCount = [
    filters.category !== 'all', filters.minPrice, filters.maxPrice
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold font-playfair text-gray-900 dark:text-white">Our Cake Collection</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            {totalCount > 0 ? `${totalCount} cakes available` : 'Browse our delicious selection'}
          </p>
        </div>

        {/* Search + Filters bar */}
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="Search cakes..."
              value={filters.search}
              onChange={e => updateFilter('search', e.target.value)}
              className="input pl-11 w-full" />
          </div>
          <select value={filters.sort} onChange={e => updateFilter('sort', e.target.value)}
            className="input hidden md:block w-48">
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button onClick={() => setShowFilters(!showFilters)}
            className="relative btn-secondary flex items-center gap-2">
            <SlidersHorizontal size={16} />
            <span className="hidden sm:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 text-white text-xs rounded-full flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Category chips */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-hide">
          {CATEGORIES.map(cat => (
            <button key={cat} onClick={() => updateFilter('category', cat)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium capitalize transition-all ${
                filters.category === cat
                  ? 'bg-amber-500 text-white shadow-md'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-amber-50 dark:hover:bg-gray-700 border border-amber-100 dark:border-gray-700'
              }`}>
              {cat}
            </button>
          ))}
        </div>

        {/* Filters panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-6">
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white">Advanced Filters</h3>
                  <button onClick={resetFilters} className="text-sm text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1">
                    <X size={14} /> Reset all
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Min Price (₹)</label>
                    <input type="number" placeholder="0" value={filters.minPrice}
                      onChange={e => updateFilter('minPrice', e.target.value)}
                      className="input w-full" min="0" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Max Price (₹)</label>
                    <input type="number" placeholder="Any" value={filters.maxPrice}
                      onChange={e => updateFilter('maxPrice', e.target.value)}
                      className="input w-full" min="0" />
                  </div>
                  <div className="md:hidden">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sort By</label>
                    <select value={filters.sort} onChange={e => updateFilter('sort', e.target.value)} className="input w-full">
                      {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Cakes grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(12)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : cakes.length === 0 ? (
          <EmptyState icon={Cake} title="No cakes found" message="Try adjusting your filters or search query."
            action={{ label: 'Clear Filters', onClick: resetFilters }} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {cakes.map((cake, i) => (
                <motion.div key={cake.id}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <CakeCard cake={cake} onAddToCart={() => handleAddToCart(cake)} />
                </motion.div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-10">
                <button onClick={() => updateFilter('page', filters.page - 1)} disabled={filters.page === 1}
                  className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-amber-100 dark:border-gray-700 disabled:opacity-40 hover:bg-amber-50 dark:hover:bg-gray-700 transition-colors">
                  <ChevronLeft size={18} />
                </button>
                {[...Array(totalPages)].map((_, i) => {
                  const p = i + 1;
                  if (p === 1 || p === totalPages || (p >= filters.page - 1 && p <= filters.page + 1))
                    return (
                      <button key={p} onClick={() => updateFilter('page', p)}
                        className={`w-10 h-10 rounded-xl font-medium text-sm transition-all ${
                          p === filters.page
                            ? 'bg-amber-500 text-white shadow-md'
                            : 'bg-white dark:bg-gray-800 border border-amber-100 dark:border-gray-700 hover:bg-amber-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                        }`}>{p}</button>
                    );
                  if (p === filters.page - 2 || p === filters.page + 2)
                    return <span key={p} className="text-gray-400">…</span>;
                  return null;
                })}
                <button onClick={() => updateFilter('page', filters.page + 1)} disabled={filters.page === totalPages}
                  className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-amber-100 dark:border-gray-700 disabled:opacity-40 hover:bg-amber-50 dark:hover:bg-gray-700 transition-colors">
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
