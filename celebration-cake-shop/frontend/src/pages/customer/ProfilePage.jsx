import { useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { User, Camera, Lock, Save, Eye, EyeOff } from 'lucide-react';
import api from '@utils/api';
import { fetchProfile } from '@store/slices/authSlice';
import { LoadingSpinner } from '@components/ui';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const dispatch    = useDispatch();
  const { user }    = useSelector(s => s.auth);
  const fileRef     = useRef(null);
  const [tab, setTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showPwd, setShowPwd] = useState({ current: false, new: false, confirm: false });

  const [profile, setProfile] = useState({
    name: user?.name || '', email: user?.email || '', phone: user?.phone || '', address: user?.address || '',
  });

  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/profile', profile);
      dispatch(fetchProfile());
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally { setSaving(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) return toast.error('Passwords do not match');
    if (passwords.new.length < 8) return toast.error('Password must be at least 8 characters');
    setSaving(true);
    try {
      await api.post('/profile/change-password', { currentPassword: passwords.current, newPassword: passwords.new });
      toast.success('Password changed successfully!');
      setPasswords({ current: '', new: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed');
    } finally { setSaving(false); }
  };

  const uploadAvatar = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData(); fd.append('avatar', file);
    try {
      await api.post('/profile/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      dispatch(fetchProfile());
      toast.success('Avatar updated!');
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); }
  };

  const TABS = [{ id: 'profile', label: 'Profile', icon: User }, { id: 'security', label: 'Security', icon: Lock }];

  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950 py-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold font-playfair text-gray-900 dark:text-white mb-8">My Profile</h1>

        {/* Avatar */}
        <div className="flex items-center gap-6 bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm mb-6">
          <div className="relative">
            <div className="w-20 h-20 rounded-full overflow-hidden bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center">
              {user?.avatarUrl
                ? <img src={user.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                : <span className="text-3xl font-bold text-white">{user?.name?.[0] || 'U'}</span>}
            </div>
            <button onClick={() => fileRef.current?.click()} disabled={uploading}
              className="absolute -bottom-1 -right-1 w-8 h-8 bg-amber-500 hover:bg-amber-400 text-white rounded-full flex items-center justify-center shadow-md transition-colors">
              {uploading ? <LoadingSpinner size="xs" /> : <Camera size={14} />}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadAvatar} />
          </div>
          <div>
            <p className="font-bold text-gray-900 dark:text-white text-lg">{user?.name}</p>
            <p className="text-gray-500 dark:text-gray-400 text-sm">{user?.email}</p>
            <span className="badge-amber capitalize mt-1 inline-block">{user?.Role?.name || 'Customer'}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white dark:bg-gray-900 rounded-xl p-1 border border-amber-100 dark:border-gray-800 mb-6 shadow-sm">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                tab === id ? 'bg-amber-500 text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        {tab === 'profile' ? (
          <motion.form initial={{ opacity: 0 }} animate={{ opacity: 1 }} onSubmit={saveProfile}
            className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
              <input type="text" required className="input w-full"
                value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
              <input type="email" required className="input w-full"
                value={profile.email} onChange={e => setProfile(p => ({ ...p, email: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
              <input type="tel" maxLength={10} className="input w-full"
                value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value.replace(/\D/g, '') }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Default Address</label>
              <textarea className="input w-full h-20 resize-none"
                value={profile.address} onChange={e => setProfile(p => ({ ...p, address: e.target.value }))} />
            </div>
            <button type="submit" disabled={saving} className="btn-primary w-full justify-center">
              {saving ? <LoadingSpinner size="sm" /> : <><Save size={16} /> Save Changes</>}
            </button>
          </motion.form>
        ) : (
          <motion.form initial={{ opacity: 0 }} animate={{ opacity: 1 }} onSubmit={changePassword}
            className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-amber-100 dark:border-gray-800 shadow-sm space-y-4">
            {['current', 'new', 'confirm'].map(field => (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 capitalize">
                  {field === 'current' ? 'Current Password' : field === 'new' ? 'New Password' : 'Confirm New Password'}
                </label>
                <div className="relative">
                  <input type={showPwd[field] ? 'text' : 'password'} required className="input w-full pr-10"
                    value={passwords[field]} onChange={e => setPasswords(p => ({ ...p, [field]: e.target.value }))} />
                  <button type="button" onClick={() => setShowPwd(p => ({ ...p, [field]: !p[field] }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                    {showPwd[field] ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            ))}
            <button type="submit" disabled={saving} className="btn-primary w-full justify-center">
              {saving ? <LoadingSpinner size="sm" /> : <><Lock size={16} /> Change Password</>}
            </button>
          </motion.form>
        )}
      </div>
    </div>
  );
}
