import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Search } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-950 flex items-center justify-center px-4">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-md">
        <motion.div className="text-9xl mb-6 select-none"
          animate={{ rotate: [0, -10, 10, -5, 5, 0] }} transition={{ duration: 1, delay: 0.5 }}>
          🎂
        </motion.div>
        <h1 className="text-6xl font-bold font-playfair text-gray-900 dark:text-white mb-2">404</h1>
        <h2 className="text-2xl font-semibold text-gray-700 dark:text-gray-200 mb-4">Page Not Found</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-8">
          Oops! Looks like this page got eaten. Let's find you something delicious instead.
        </p>
        <div className="flex gap-4 justify-center">
          <Link to="/" className="btn-primary">
            <Home size={16} /> Go Home
          </Link>
          <Link to="/catalog" className="btn-secondary">
            <Search size={16} /> Browse Cakes
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
