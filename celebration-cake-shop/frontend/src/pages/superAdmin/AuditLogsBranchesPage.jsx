import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ClipboardList, Search, Filter, Building2, Plus, Pencil, Trash2, MapPin } from 'lucide-react';
import api from '@utils/api';
import { LoadingSpinner, EmptyState, Modal } from '@components/ui';
import toast from 'react-hot-toast';

// ── AuditLogsPage ──────────────────────────────────────────────────────────
const ACTION_COLORS = {
  login: 'badge-blue', logout: 'badge-gray',
  create: 'badge-green', update: 'badge-amber', delete: 'badge-red',
  suspend: 'badge-red', activate: 'badge-green', order: 'badge-blue',
  payment: 'badge-green', refund: 'badge-amber',
};

export function AuditLogsPage() {
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [page, setPage]       = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (actionFilter !== 'all') params.set('action', actionFilter);
        params.set('page', page); params.set('limit', 25);
        const { data } = await api.get(`/super-admin/audit-logs?${params}`);
        setLogs(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
      } catch { toast.error('Failed to load audit logs'); }
      finally { setLoading(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [search, actionFilter, page]);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold font-playfair text-white flex items-center gap-3">
        <ClipboardList size={24} className="text-amber-400" /> Audit Logs
      </h1>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Search by user or description..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="input pl-9 w-full bg-gray-800 border-gray-700 text-white placeholder-gray-500" />
        </div>
        <select value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(1); }}
          className="input w-40 bg-gray-800 border-gray-700 text-white">
          <option value="all">All Actions</option>
          {Object.keys(ACTION_COLORS).map(a => <option key={a} value={a} className="capitalize">{a}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center h-48 items-center"><LoadingSpinner size="lg" /></div>
      ) : logs.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No audit logs" message="User actions will appear here." />
      ) : (
        <>
          <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-700/50">
                  <tr>
                    {['Time', 'User', 'Action', 'Resource', 'IP', 'Description'].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700/50">
                  {logs.map((log, i) => (
                    <motion.tr key={log.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                      className="hover:bg-gray-700/30 transition-colors">
                      <td className="px-5 py-3 text-gray-400 text-xs whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-5 py-3">
                        <p className="text-white text-xs font-medium">{log.User?.name || log.userId || 'System'}</p>
                        <p className="text-gray-500 text-xs">{log.User?.email}</p>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`${ACTION_COLORS[log.action] || 'badge-gray'} text-xs capitalize`}>{log.action}</span>
                      </td>
                      <td className="px-5 py-3 text-gray-300 text-xs capitalize">{log.resource || '—'}</td>
                      <td className="px-5 py-3 text-gray-400 text-xs font-mono">{log.ipAddress || '—'}</td>
                      <td className="px-5 py-3 text-gray-300 text-xs max-w-xs truncate">{log.description || '—'}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button onClick={() => setPage(p => p - 1)} disabled={page === 1}
                className="px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 disabled:opacity-40 text-sm text-gray-300">Previous</button>
              <span className="text-sm text-gray-400">Page {page} of {totalPages}</span>
              <button onClick={() => setPage(p => p + 1)} disabled={page === totalPages}
                className="px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 disabled:opacity-40 text-sm text-gray-300">Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── BranchesPage ───────────────────────────────────────────────────────────
const EMPTY_BRANCH = { name: '', city: '', state: '', address: '', phone: '', email: '', isActive: true };

function BranchModal({ branch, onClose, onSave }) {
  const [form, setForm]     = useState(branch || EMPTY_BRANCH);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (branch?.id) {
        await api.put(`/super-admin/branches/${branch.id}`, form);
        toast.success('Branch updated!');
      } else {
        await api.post('/super-admin/branches', form);
        toast.success('Branch created!');
      }
      onSave();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <Modal onClose={onClose} title={branch?.id ? 'Edit Branch' : 'Add Branch'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Branch Name *</label>
            <input type="text" required className="input w-full" value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">City *</label>
            <input type="text" required className="input w-full" value={form.city}
              onChange={e => setForm(p => ({ ...p, city: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">State</label>
            <input type="text" className="input w-full" value={form.state}
              onChange={e => setForm(p => ({ ...p, state: e.target.value }))} />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address</label>
            <input type="text" className="input w-full" value={form.address}
              onChange={e => setForm(p => ({ ...p, address: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
            <input type="tel" className="input w-full" value={form.phone}
              onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
            <input type="email" className="input w-full" value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
          </div>
        </div>
        <label className="flex items-center gap-3 cursor-pointer">
          <div onClick={() => setForm(p => ({ ...p, isActive: !p.isActive }))}
            className={`w-10 h-6 rounded-full transition-colors ${form.isActive ? 'bg-amber-500' : 'bg-gray-200 dark:bg-gray-700'} relative`}>
            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${form.isActive ? 'translate-x-4' : 'translate-x-0.5'}`} />
          </div>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Branch Active</span>
        </label>
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
            {saving ? <LoadingSpinner size="sm" /> : branch?.id ? 'Save Changes' : 'Add Branch'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function BranchesPage() {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null);

  const fetchBranches = async () => {
    try {
      const { data } = await api.get('/super-admin/branches');
      setBranches(data.data || []);
    } catch { toast.error('Failed to load branches'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBranches(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this branch?')) return;
    try {
      await api.delete(`/super-admin/branches/${id}`);
      setBranches(prev => prev.filter(b => b.id !== id));
      toast.success('Branch deleted');
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold font-playfair text-white">Branches</h1>
        <button onClick={() => setModal('add')} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Branch
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center h-48 items-center"><LoadingSpinner size="lg" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {branches.map((branch, i) => (
            <motion.div key={branch.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className="bg-gray-800 rounded-2xl p-5 border border-gray-700 hover:border-amber-600 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                    <Building2 className="text-amber-400" size={18} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{branch.name}</h3>
                    <p className="text-xs text-gray-400">{branch.city}, {branch.state}</p>
                  </div>
                </div>
                <span className={`badge-${branch.isActive ? 'green' : 'red'} text-xs`}>
                  {branch.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              {branch.address && (
                <p className="flex items-start gap-1.5 text-xs text-gray-400 mb-3">
                  <MapPin size={11} className="mt-0.5 flex-shrink-0" /> {branch.address}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-400 mb-4">
                {branch.phone && <p>📞 {branch.phone}</p>}
                {branch.email && <p>✉️ {branch.email}</p>}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setModal(branch)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-200 text-xs transition-colors">
                  <Pencil size={12} /> Edit
                </button>
                <button onClick={() => handleDelete(branch.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-gray-700 hover:bg-red-900/40 text-gray-200 hover:text-red-400 text-xs transition-colors">
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {modal && (
          <BranchModal branch={modal === 'add' ? null : modal}
            onClose={() => setModal(null)}
            onSave={() => { setModal(null); fetchBranches(); }} />
        )}
      </AnimatePresence>
    </div>
  );
}

export default AuditLogsPage;
