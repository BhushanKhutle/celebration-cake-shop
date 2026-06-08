import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Plus, Search, ShieldBan, Trash2, Shield, Eye, EyeOff } from 'lucide-react';
import api from '@utils/api';
import { LoadingSpinner, EmptyState, Modal } from '@components/ui';
import toast from 'react-hot-toast';

const ROLE_COLORS = { superadmin: 'badge-red', admin: 'badge-blue', customer: 'badge-gray' };

function AddAdminModal({ branches, onClose, onSave }) {
  const [form, setForm]     = useState({ name: '', email: '', password: '', branchId: branches[0]?.id || '' });
  const [saving, setSaving] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) return toast.error('Password must be at least 8 characters');
    setSaving(true);
    try {
      await api.post('/super-admin/users/create-admin', form);
      toast.success('Admin created successfully!');
      onSave();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to create admin'); }
    finally { setSaving(false); }
  };

  return (
    <Modal onClose={onClose} title="Create New Admin">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name *</label>
          <input type="text" required className="input w-full" value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email *</label>
          <input type="email" required className="input w-full" value={form.email}
            onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password *</label>
          <div className="relative">
            <input type={showPwd ? 'text' : 'password'} required minLength={8} className="input w-full pr-10"
              value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
            <button type="button" onClick={() => setShowPwd(!showPwd)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assign Branch</label>
          <select className="input w-full" value={form.branchId}
            onChange={e => setForm(p => ({ ...p, branchId: e.target.value }))}>
            {branches.map(b => <option key={b.id} value={b.id}>{b.name} – {b.city}</option>)}
          </select>
        </div>
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
            {saving ? <LoadingSpinner size="sm" /> : <><Shield size={14} /> Create Admin</>}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function SuperAdminUsersPage() {
  const [users, setUsers]     = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [actionUser, setActionUser] = useState(null);

  const fetchUsers = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (roleFilter !== 'all') params.set('role', roleFilter);
      const [usersRes, branchesRes] = await Promise.all([
        api.get(`/super-admin/users?${params}`),
        api.get('/super-admin/branches'),
      ]);
      setUsers(usersRes.data.data || []);
      setBranches(branchesRes.data.data || []);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, [search, roleFilter]);

  const handleSuspend = async (user) => {
    const action = user.isActive ? 'suspend' : 'activate';
    if (!confirm(`${action === 'suspend' ? 'Suspend' : 'Activate'} ${user.name}?`)) return;
    try {
      await api.patch(`/super-admin/users/${user.id}/status`, { isActive: !user.isActive });
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: !u.isActive } : u));
      toast.success(`User ${action}d`);
    } catch { toast.error(`Failed to ${action} user`); }
  };

  const handleDelete = async (user) => {
    if (!confirm(`Permanently delete ${user.name}? This cannot be undone.`)) return;
    try {
      await api.delete(`/super-admin/users/${user.id}`);
      setUsers(prev => prev.filter(u => u.id !== user.id));
      toast.success('User deleted');
    } catch { toast.error('Failed to delete user'); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold font-playfair text-white">Users</h1>
        <button onClick={() => setShowAddModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Admin
        </button>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Search users..." value={search}
            onChange={e => setSearch(e.target.value)}
            className="input pl-9 w-full bg-gray-800 border-gray-700 text-white placeholder-gray-500" />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
          className="input w-36 bg-gray-800 border-gray-700 text-white">
          <option value="all">All Roles</option>
          <option value="superadmin">Super Admin</option>
          <option value="admin">Admin</option>
          <option value="customer">Customer</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center h-48 items-center"><LoadingSpinner size="lg" /></div>
      ) : (
        <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-700/50">
                <tr>
                  {['User', 'Role', 'Branch', 'Orders', 'Status', 'Joined', 'Actions'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700/50">
                {users.map((user, i) => (
                  <motion.tr key={user.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                    className="hover:bg-gray-700/30 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {user.name?.[0] || 'U'}
                        </div>
                        <div>
                          <p className="font-medium text-white">{user.name}</p>
                          <p className="text-xs text-gray-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`${ROLE_COLORS[user.Role?.name] || 'badge-gray'} capitalize text-xs`}>
                        {user.Role?.name || 'N/A'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-300 text-xs">{user.Branch?.name || '—'}</td>
                    <td className="px-5 py-3 text-gray-300">{user.orderCount || 0}</td>
                    <td className="px-5 py-3">
                      <span className={`badge-${user.isActive ? 'green' : 'red'} text-xs`}>
                        {user.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-400 text-xs">
                      {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleSuspend(user)} title={user.isActive ? 'Suspend' : 'Activate'}
                          className="p-1.5 rounded-lg hover:bg-gray-600 text-gray-300 hover:text-amber-400 transition-colors">
                          <ShieldBan size={14} />
                        </button>
                        <button onClick={() => handleDelete(user)} title="Delete"
                          className="p-1.5 rounded-lg hover:bg-gray-600 text-gray-300 hover:text-red-400 transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
                {!users.length && (
                  <tr><td colSpan={7} className="px-5 py-8 text-center text-gray-500">No users found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AnimatePresence>
        {showAddModal && (
          <AddAdminModal branches={branches} onClose={() => setShowAddModal(false)}
            onSave={() => { setShowAddModal(false); fetchUsers(); }} />
        )}
      </AnimatePresence>
    </div>
  );
}
