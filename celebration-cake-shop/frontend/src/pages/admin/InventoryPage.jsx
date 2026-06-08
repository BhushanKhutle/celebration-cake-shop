// InventoryPage.jsx
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Package, RefreshCw, AlertTriangle } from 'lucide-react';
import api from '@utils/api';
import { LoadingSpinner, Modal } from '@components/ui';
import toast from 'react-hot-toast';

function RestockModal({ item, onClose, onSave }) {
  const [qty, setQty]     = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!qty || parseInt(qty) <= 0) return toast.error('Enter a valid quantity');
    setSaving(true);
    try {
      await api.patch(`/admin/inventory/${item.id}`, { quantity: parseInt(item.quantity) + parseInt(qty) });
      toast.success(`${item.Cake?.name} restocked by ${qty}`);
      onSave();
    } catch { toast.error('Restock failed'); }
    finally { setSaving(false); }
  };

  return (
    <Modal onClose={onClose} title="Restock Item">
      <div className="space-y-4">
        <div className="bg-amber-50 dark:bg-gray-800 rounded-xl p-4 text-sm">
          <p className="font-medium text-gray-900 dark:text-white">{item.Cake?.name}</p>
          <p className="text-gray-500 dark:text-gray-400">{item.Branch?.name}</p>
          <p className="text-amber-600 dark:text-amber-400 mt-1">Current stock: <span className="font-bold">{item.quantity}</span></p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Add Quantity</label>
          <input type="number" min="1" className="input w-full" value={qty} onChange={e => setQty(e.target.value)} placeholder="e.g. 10" />
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
            {saving ? <LoadingSpinner size="sm" /> : 'Restock'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function InventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [restockItem, setRestockItem] = useState(null);
  const [branchFilter, setBranchFilter] = useState('all');
  const [branches, setBranches]   = useState([]);

  const fetchInventory = async () => {
    try {
      const params = branchFilter !== 'all' ? `?branchId=${branchFilter}` : '';
      const { data } = await api.get(`/admin/inventory${params}`);
      setInventory(data.data || []);
      const uniqueBranches = [...new Map((data.data || []).map(i => [i.Branch?.id, i.Branch])).values()].filter(Boolean);
      setBranches(uniqueBranches);
    } catch { toast.error('Failed to load inventory'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchInventory(); }, [branchFilter]);

  const lowStock  = inventory.filter(i => i.quantity <= 5);
  const outOfStock = inventory.filter(i => i.quantity === 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold font-playfair text-gray-900 dark:text-white">Inventory</h1>
        <div className="flex items-center gap-3">
          <select value={branchFilter} onChange={e => setBranchFilter(e.target.value)} className="input w-44">
            <option value="all">All Branches</option>
            {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button onClick={fetchInventory} className="btn-secondary flex items-center gap-2">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Alert banners */}
      {outOfStock.length > 0 && (
        <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
          <AlertTriangle className="text-red-500 flex-shrink-0" size={18} />
          <p className="text-sm text-red-700 dark:text-red-300">{outOfStock.length} item(s) out of stock!</p>
        </div>
      )}
      {lowStock.length > 0 && outOfStock.length === 0 && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-700">
          <AlertTriangle className="text-amber-500 flex-shrink-0" size={18} />
          <p className="text-sm text-amber-700 dark:text-amber-300">{lowStock.length} item(s) running low (≤5 units)</p>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center h-48 items-center"><LoadingSpinner size="lg" /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {inventory.map((item, i) => (
            <motion.div key={item.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className={`bg-white dark:bg-gray-900 rounded-2xl p-5 border shadow-sm ${
                item.quantity === 0 ? 'border-red-200 dark:border-red-800' :
                item.quantity <= 5 ? 'border-amber-200 dark:border-amber-700' :
                'border-amber-100 dark:border-gray-800'
              }`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">{item.Cake?.name}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{item.Branch?.name}</p>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-lg ${
                  item.quantity === 0 ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' :
                  item.quantity <= 5 ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' :
                  'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                }`}>
                  {item.quantity === 0 ? 'Out of Stock' : `${item.quantity} units`}
                </span>
              </div>

              {/* Stock bar */}
              <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2 mb-3">
                <div className={`h-2 rounded-full transition-all ${
                  item.quantity === 0 ? 'bg-red-500' : item.quantity <= 5 ? 'bg-amber-500' : 'bg-green-500'
                }`} style={{ width: `${Math.min(100, (item.quantity / (item.maxStock || 50)) * 100)}%` }} />
              </div>

              <button onClick={() => setRestockItem(item)}
                className="btn-secondary w-full text-xs py-2">
                <Package size={13} className="mr-1" /> Restock
              </button>
            </motion.div>
          ))}
        </div>
      )}

      {restockItem && (
        <RestockModal item={restockItem} onClose={() => setRestockItem(null)}
          onSave={() => { setRestockItem(null); fetchInventory(); }} />
      )}
    </div>
  );
}

export default InventoryPage;
