let client = null;

const connect = async () => {
  try {
    const { createClient } = require('redis');
    client = createClient({
      url: process.env.REDIS_URL || `redis://:${process.env.REDIS_PASSWORD}@${process.env.REDIS_HOST || 'redis'}:6379`,
      socket: { reconnectStrategy: (retries) => Math.min(retries * 100, 3000) },
    });
    client.on('error', (err) => console.warn('Redis error:', err.message));
    await client.connect();
    console.log('✅ Redis connected');
  } catch (e) {
    console.warn('⚠️  Redis unavailable — caching disabled:', e.message);
    client = null;
  }
};

connect();

const get    = async (key) => { try { return client ? await client.get(key) : null; } catch { return null; } };
const set    = async (key, val, ttl) => { try { if (client) await client.set(key, val, ttl ? { EX: ttl } : undefined); } catch {} };
const del    = async (key) => { try { if (client) await client.del(key); } catch {} };
const exists = async (key) => { try { return client ? await client.exists(key) : 0; } catch { return 0; } };

module.exports = { get, set, del, exists, getClient: () => client };
