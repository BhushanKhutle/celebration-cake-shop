/**
 * Health Check Routes
 */
const express = require('express');
const { sequelize } = require('../models');
const redis = require('../utils/redis');
const os = require('os');

const healthRouter = express.Router();

healthRouter.get('/health', async (req, res) => {
  const start = Date.now();
  const checks = { status: 'ok', timestamp: new Date().toISOString(), checks: {} };

  // DB check
  try {
    await sequelize.authenticate();
    checks.checks.database = { status: 'ok', latency: Date.now() - start + 'ms' };
  } catch {
    checks.checks.database = { status: 'fail' };
    checks.status = 'degraded';
  }

  // Redis check
  try {
    await redis.ping();
    checks.checks.redis = { status: 'ok' };
  } catch {
    checks.checks.redis = { status: 'fail' };
    checks.status = 'degraded';
  }

  checks.checks.system = {
    uptime: Math.floor(process.uptime()) + 's',
    memory: Math.round(process.memoryUsage().rss / 1024 / 1024) + 'MB',
    cpu: os.loadavg()[0].toFixed(2)
  };

  res.status(checks.status === 'ok' ? 200 : 503).json(checks);
});

healthRouter.get('/health/ready', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.json({ status: 'ready' });
  } catch {
    res.status(503).json({ status: 'not ready' });
  }
});

healthRouter.get('/health/live', (req, res) => {
  res.json({ status: 'alive' });
});

module.exports = { healthRouter };

// Compatibility export
module.exports = healthRouter;
