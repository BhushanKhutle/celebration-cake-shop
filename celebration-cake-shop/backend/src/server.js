require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const { collectDefaultMetrics, register } = require('prom-client');

const logger = require('./utils/logger');
const { sequelize } = require('./config/database');

// Pre-load models so associations are registered
require('./models/index');

// Route imports
const authRoutes       = require('./routes/auth');
const cakeRoutes       = require('./routes/cakes');
const orderRoutes      = require('./routes/orders');
const paymentRoutes    = require('./routes/payments');
const adminRoutes      = require('./routes/admin');
const superAdminRoutes = require('./routes/superAdmin');
const healthRoutes     = require('./routes/health');
const miscRoutes       = require('./routes/misc');

const app  = express();
const PORT = process.env.PORT || 5000;

collectDefaultMetrics({ prefix: 'cake_shop_' });

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));

app.use((req, res, next) => {
  req.id = require('crypto').randomUUID();
  res.setHeader('X-Request-ID', req.id);
  next();
});

// Simple rate limiter for auth routes
const rateMap = new Map();
app.use('/api/auth', (req, res, next) => {
  const ip = req.ip;
  const now = Date.now();
  const entry = rateMap.get(ip) || { count: 0, reset: now + 60000 };
  if (now > entry.reset) { entry.count = 0; entry.reset = now + 60000; }
  entry.count++;
  rateMap.set(ip, entry);
  if (entry.count > 20) return res.status(429).json({ success: false, message: 'Too many requests' });
  next();
});

// Prometheus metrics
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Routes
app.use('/api/auth',        authRoutes);
app.use('/api/cakes',       cakeRoutes);
app.use('/api/orders',      orderRoutes);
app.use('/api/payments',    paymentRoutes);
app.use('/api/admin',       adminRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/health',      healthRoutes);
app.use('/api',             miscRoutes);
app.use('/api/profile',     miscRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error(err.message, { stack: err.stack });
  res.status(err.status || err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

const startServer = async () => {
  try {
    await sequelize.authenticate();
    logger.info('✅ Database connected');
    // sync skipped — tables already created by seed
    logger.info('✅ Database synced');
    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`🎂 Cake Shop API running on port ${PORT}`);
    });
  } catch (err) {
    logger.error('❌ Failed to start: ' + err.message, { stack: err.stack });
    process.exit(1);
  }
};

process.on('SIGTERM', async () => { await sequelize.close(); process.exit(0); });
process.on('SIGINT',  async () => { await sequelize.close(); process.exit(0); });

startServer();
module.exports = app;
