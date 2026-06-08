import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { ShoppingCart, Heart, User, Search, Menu, X, Moon, Sun, ChefHat } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { logout } from '../../store/slices/authSlice';
import { toggleTheme } from '../../store/slices/themeSlice';
import { selectCartCount } from '../../store/slices/cartSlice';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/cakes', label: 'Our Cakes' },
  { to: '/cakes?category=Birthday', label: 'Birthday' },
  { to: '/cakes?category=Wedding', label: 'Wedding' },
  { to: '/cakes?category=Custom', label: 'Custom' },
];

export default function CustomerLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const { mode } = useSelector(s => s.theme);
  const cartCount = useSelector(selectCartCount);
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/cakes?search=${encodeURIComponent(search.trim())}`);
      setSearchOpen(false);
      setSearch('');
    }
  };

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/');
  };

  const userRole = user?.Role?.name || user?.role;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top announcement bar */}
      <div className="bg-amber-600 text-white text-center py-1.5 text-sm font-medium">
        🎂 Use code <span className="font-bold">CAKE10</span> for 10% off your first order!
      </div>

      {/* Navbar */}
      <nav className="sticky top-0 z-40 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-amber-100 dark:border-gray-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 bg-amber-600 rounded-xl flex items-center justify-center">
                <ChefHat className="w-5 h-5 text-white" />
              </div>
              <span className="font-display text-xl font-bold text-amber-700 dark:text-amber-400 hidden sm:block">
                Celebration Cakes
              </span>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map(l => (
                <Link
                  key={l.to}
                  to={l.to}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === l.to
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
                      : 'text-gray-600 hover:text-amber-700 dark:text-gray-300 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </div>

            {/* Right icons */}
            <div className="flex items-center gap-2">
              {/* Search */}
              <button onClick={() => setSearchOpen(true)} className="btn-ghost p-2">
                <Search className="w-5 h-5" />
              </button>

              {/* Theme toggle */}
              <button onClick={() => dispatch(toggleTheme())} className="btn-ghost p-2">
                {mode === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Cart */}
              <Link to="/cart" className="btn-ghost p-2 relative">
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-amber-600 text-white text-xs rounded-full flex items-center justify-center font-bold">
                    {cartCount > 9 ? '9+' : cartCount}
                  </span>
                )}
              </Link>

              {/* Wishlist */}
              {isAuthenticated && (
                <Link to="/wishlist" className="btn-ghost p-2">
                  <Heart className="w-5 h-5" />
                </Link>
              )}

              {/* User menu */}
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-amber-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-amber-600 flex items-center justify-center">
                    {user?.profileImage
                      ? <img src={user.profileImage} alt="" className="w-7 h-7 rounded-full object-cover" />
                      : <User className="w-4 h-4 text-white" />
                    }
                  </div>
                  {isAuthenticated && <span className="text-sm font-medium hidden sm:block">{user?.firstName}</span>}
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                      className="absolute right-0 mt-2 w-48 card py-1 z-50"
                      onMouseLeave={() => setUserMenuOpen(false)}
                    >
                      {isAuthenticated ? (
                        <>
                          <Link to="/profile" className="block px-4 py-2 text-sm hover:bg-amber-50 dark:hover:bg-gray-700">Profile</Link>
                          <Link to="/orders" className="block px-4 py-2 text-sm hover:bg-amber-50 dark:hover:bg-gray-700">My Orders</Link>
                          {(userRole === 'admin' || userRole === 'super_admin') && (
                            <Link to="/admin/dashboard" className="block px-4 py-2 text-sm text-amber-700 font-medium hover:bg-amber-50 dark:hover:bg-gray-700">Admin Panel</Link>
                          )}
                          {userRole === 'super_admin' && (
                            <Link to="/super-admin/dashboard" className="block px-4 py-2 text-sm text-amber-700 font-medium hover:bg-amber-50 dark:hover:bg-gray-700">Super Admin</Link>
                          )}
                          <hr className="my-1 border-gray-100 dark:border-gray-700" />
                          <button onClick={handleLogout} className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-gray-700">
                            Sign Out
                          </button>
                        </>
                      ) : (
                        <>
                          <Link to="/login" className="block px-4 py-2 text-sm hover:bg-amber-50 dark:hover:bg-gray-700">Sign In</Link>
                          <Link to="/register" className="block px-4 py-2 text-sm hover:bg-amber-50 dark:hover:bg-gray-700">Create Account</Link>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Mobile menu button */}
              <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden btn-ghost p-2">
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-amber-100 dark:border-gray-700 bg-white dark:bg-gray-900"
            >
              <div className="px-4 py-3 flex flex-col gap-1">
                {NAV_LINKS.map(l => (
                  <Link
                    key={l.to} to={l.to}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-amber-50 dark:hover:bg-gray-800"
                    onClick={() => setMenuOpen(false)}
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Search overlay */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center pt-24 px-4"
            onClick={() => setSearchOpen(false)}
          >
            <motion.form
              initial={{ y: -20 }} animate={{ y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-4 w-full max-w-xl"
              onClick={e => e.stopPropagation()}
              onSubmit={handleSearch}
            >
              <div className="flex items-center gap-3">
                <Search className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <input
                  autoFocus
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search cakes, flavors, occasions..."
                  className="flex-1 bg-transparent outline-none text-gray-900 dark:text-white placeholder:text-gray-400 text-lg"
                />
                <button type="button" onClick={() => setSearchOpen(false)}>
                  <X className="w-5 h-5 text-gray-400 hover:text-gray-600" />
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 pt-12 pb-6 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-amber-600 rounded-lg flex items-center justify-center">
                  <ChefHat className="w-4 h-4 text-white" />
                </div>
                <span className="font-display text-lg font-bold text-white">Celebration Cakes</span>
              </div>
              <p className="text-sm leading-relaxed">Premium handcrafted cakes for every celebration. Made with love and finest ingredients.</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Quick Links</h4>
              <ul className="space-y-2 text-sm">
                {['Home', 'Our Cakes', 'Custom Orders', 'About Us'].map(l => (
                  <li key={l}><a href="#" className="hover:text-amber-400 transition-colors">{l}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Categories</h4>
              <ul className="space-y-2 text-sm">
                {['Birthday Cakes', 'Wedding Cakes', 'Kids Cakes', 'Cupcakes'].map(c => (
                  <li key={c}><a href="#" className="hover:text-amber-400 transition-colors">{c}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Contact</h4>
              <ul className="space-y-2 text-sm">
                <li>📧 hello@celebrationcakeshop.com</li>
                <li>📞 +91 99999 99999</li>
                <li>📍 Mumbai, India</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-700 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm">
            <p>© 2024 Celebration Cake Shop. All rights reserved.</p>
            <div className="flex gap-4">
              <a href="#" className="hover:text-amber-400">Privacy Policy</a>
              <a href="#" className="hover:text-amber-400">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
