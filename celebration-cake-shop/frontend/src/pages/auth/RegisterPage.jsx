import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { ChefHat, User, Mail, Lock, Phone } from 'lucide-react';
import { register } from '../../store/slices/authSlice';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector(s => s.auth);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', phone: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await dispatch(register(form));
    if (register.fulfilled.match(result)) {
      toast.success('Account created! Please check your email to verify. 🎉');
      navigate('/login');
    } else {
      toast.error(result.payload || 'Registration failed');
    }
  };

  const f = (key) => ({ value: form[key], onChange: (e) => setForm(p => ({ ...p, [key]: e.target.value })) });

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <div className="w-12 h-12 bg-amber-600 rounded-2xl flex items-center justify-center shadow-glow">
              <ChefHat className="w-7 h-7 text-white" />
            </div>
          </Link>
          <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-white">Create Account</h1>
          <p className="text-gray-500 mt-1">Join Celebration Cake Shop today</p>
        </div>
        <div className="card p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">First Name</label>
                <input type="text" required className="input" placeholder="Priya" {...f('firstName')} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Last Name</label>
                <input type="text" required className="input" placeholder="Sharma" {...f('lastName')} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Email</label>
              <input type="email" required className="input" placeholder="you@example.com" {...f('email')} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Phone (optional)</label>
              <input type="tel" className="input" placeholder="+91 99999 99999" {...f('phone')} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Password</label>
              <input type="password" required className="input" placeholder="Min 8 chars, uppercase, number, special" {...f('password')} />
              <p className="text-xs text-gray-400 mt-1">Must include uppercase, number, and special character</p>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3 text-base mt-2">
              {loading ? 'Creating Account...' : 'Create Account 🎂'}
            </button>
          </form>
          <p className="text-center text-sm text-gray-500 mt-6">
            Already have an account? <Link to="/login" className="text-amber-600 font-medium hover:text-amber-700">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
