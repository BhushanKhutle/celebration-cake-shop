/**
 * Redis client utility
 */
const { createClient } = require('redis');
const logger = require('./logger');

const client = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: { reconnectStrategy: (retries) => Math.min(retries * 100, 3000) }
});

client.on('error', (err) => logger.error('Redis client error:', err));
client.on('connect', () => logger.info('Redis connected'));
client.on('reconnecting', () => logger.warn('Redis reconnecting'));

// Connect on startup
(async () => { try { await client.connect(); } catch (e) { logger.error('Redis connection failed:', e); } })();

module.exports = client;
