import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Search, Star, X, Upload, Image as ImageIcon } from 'lucide-react';
import api from '@utils/api';
import { LoadingSpinner, EmptyState, Modal } from '@components/ui';
import toast from 'react-hot-toast';

const CATEGORIES = ['birthday', 'wedding', 'anniversary', 'kids', 'custom', 'cupcakes'];
const EMPTY_CAKE = { name: '', description: '', price: '', category: 'birthday', featured: false, imageUrl: '' };

function CakeFormModal({ cake, onClose, onSave }) {
  const [form, setForm]     = useState(cake || EMPTY_CAKE);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview]     = useState(cake?.imageUrl || '');

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imageUrl = form.imageUrl;
      if (imageFile) {
        const fd = new FormData(); fd.append('image', imageFile);
        const { data: imgRes } = await api.post('/cakes/upload-image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        imageUrl = imgRes.data.url;
      }
      const payload = { ...form, price: parseFloat(form.price), imageUrl };
      if (cake?.id) {
        await api.put(`/cakes/${cake.id}`, payload);
        toast.success('Cake updated!');
      } else {
        await api.post('/cakes', payload);
        toast.success('Cake added!');
      }
      onSave();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <Modal onClose={onClose} title={cake?.id ? 'Edit Cake' : 'Add New Cake'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Image upload */}
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-xl bg-amber-50 dark:bg-gray-800 overflow-hidden flex items-center justify-center border-2 border-dashed border-amber-200 dark:border-gray-600">
            {preview ? <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              : <ImageIcon className="text-amber-300" size={24} />}
          </div>
          <label className="btn-secondary cursor-pointer flex items-center gap-2 text-sm">
            <Upload size={14} /> Upload Image
            <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name *</label>
            <input type="text" required className="input w-full" value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category *</label>
            <select className="input w-full" value={form.category}
              onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
              {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Base Price (₹) *</label>
            <input type="number" required min="1" step="0.01" className="input w-full" value={form.price}
              onChange={e => setForm(p => ({ ...p, price: e.target.value }))} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
          <textarea className="input w-full h-24 resize-none" value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <div onClick={() => setForm(p => ({ ...p, featured: !p.featured }))}
            className={`w-10 h-6 rounded-full transition-colors ${form.featured ? 'bg-amber-500' : 'bg-gray-200 dark:bg-gray-700'} relative`}>
            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${form.featured ? 'translate-x-4' : 'translate-x-0.5'}`} />
          </div>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Featured cake</span>
        </label>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
            {saving ? <LoadingSpinner size="sm" /> : cake?.id ? 'Save Changes' : 'Add Cake'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminCakesPage() {
  const [cakes, setCakes]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modal, setModal]     = useState(null); // null | 'add' | cake object
  const [deleting, setDeleting] = useState(null);

  const fetchCakes = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (categoryFilter !== 'all') params.set('category', categoryFilter);
      params.set('limit', 100);
      const { data } = await api.get(`/cakes?${params}`);
      setCakes(data.data || []);
    } catch { toast.error('Failed to load cakes'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCakes(); }, [search, categoryFilter]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this cake? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await api.delete(`/cakes/${id}`);
      setCakes(prev => prev.filter(c => c.id !== id));
      toast.success('Cake deleted');
    } catch { toast.error('Delete failed'); }
    finally { setDeleting(null); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold font-playfair text-gray-900 dark:text-white">Cakes</h1>
        <button onClick={() => setModal('add')} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Cake
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Search cakes..." value={search}
            onChange={e => setSearch(e.target.value)} className="input pl-9 w-full" />
        </div>
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="input w-44">
          <option value="all">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center h-48"><LoadingSpinner size="lg" /></div>
      ) : cakes.length === 0 ? (
        <EmptyState title="No cakes found" message="Add your first cake to get started."
          action={{ label: 'Add Cake', onClick: () => setModal('add') }} />
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-amber-100 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-amber-50 dark:bg-gray-800/50">
                <tr>
                  {['Cake', 'Category', 'Price', 'Rating', 'Featured', 'Actions'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-50 dark:divide-gray-800">
                {cakes.map(cake => (
                  <motion.tr key={cake.id} layout
                    className="hover:bg-amber-50/50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-gray-800 overflow-hidden flex-shrink-0 flex items-center justify-center text-lg">
                          {cake.imageUrl ? <img src={cake.imageUrl} alt={cake.name} className="w-full h-full object-cover" /> : '🎂'}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{cake.name}</p>
                          <p className="text-xs text-gray-400 truncate max-w-[200px]">{cake.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 capitalize">
                      <span className="badge-blue">{cake.category}</span>
                    </td>
                    <td className="px-5 py-3 font-semibold text-amber-600 dark:text-amber-400">
                      ₹{parseFloat(cake.price).toLocaleString()}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1 text-amber-400">
                        <Star size={13} fill="currentColor" />
                        <span className="text-gray-700 dark:text-gray-300 text-xs">{parseFloat(cake.averageRating || 0).toFixed(1)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`badge-${cake.featured ? 'green' : 'gray'}`}>
                        {cake.featured ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => setModal(cake)}
                          className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-gray-700 text-amber-600 dark:text-amber-400 transition-colors">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => handleDelete(cake.id)} disabled={deleting === cake.id}
                          className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 transition-colors">
                          {deleting === cake.id ? <LoadingSpinner size="xs" /> : <Trash2 size={15} />}
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {modal && (
          <CakeFormModal
            cake={modal === 'add' ? null : modal}
            onClose={() => setModal(null)}
            onSave={() => { setModal(null); fetchCakes(); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
