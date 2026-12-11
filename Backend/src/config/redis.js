/**
 * config/redis.js
 *
 * Redis cache abstraction with graceful in-memory fallback.
 * Uses real Redis when REDIS_URL is reachable; otherwise keeps an in-memory TTL store
 * so local development never breaks when Redis is offline.
 */

const Redis = require('ioredis');

let redisClient = null;
let redisReady = false;

// In-memory TTL fallback map: key -> { value, expiresAt }
const memoryStore = new Map();
const stats = { hits: 0, misses: 0, sets: 0, invalidations: 0 };

const initRedis = () => {
  const url = process.env.REDIS_URL;
  if (!url) {
    console.log('ℹ️  REDIS_URL not set — using in-memory cache fallback');
    return null;
  }

  try {
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: (times) => (times > 2 ? null : Math.min(times * 500, 2000)),
    });

    redisClient.on('ready', () => {
      redisReady = true;
      console.log('✅ Redis connected');
    });

    redisClient.on('error', (err) => {
      if (redisReady) {
        console.warn('⚠️  Redis error, falling back to memory cache:', err.message);
      }
      redisReady = false;
    });

    redisClient.on('end', () => {
      redisReady = false;
    });
  } catch (err) {
    console.warn('⚠️  Redis init failed, using in-memory cache:', err.message);
    redisClient = null;
    redisReady = false;
  }

  return redisClient;
};

const getCache = async (key) => {
  if (redisReady && redisClient) {
    try {
      const raw = await redisClient.get(key);
      if (raw !== null) {
        stats.hits += 1;
        return JSON.parse(raw);
      }
      stats.misses += 1;
      return null;
    } catch {
      // fall through to memory store
    }
  }

  const entry = memoryStore.get(key);
  if (!entry) {
    stats.misses += 1;
    return null;
  }
  if (Date.now() > entry.expiresAt) {
    memoryStore.delete(key);
    stats.misses += 1;
    return null;
  }
  stats.hits += 1;
  return entry.value;
};

const setCache = async (key, value, ttlSeconds = 60) => {
  stats.sets += 1;
  if (redisReady && redisClient) {
    try {
      await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
      return;
    } catch {
      // fall through
    }
  }
  memoryStore.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
};

const delCacheByPrefix = async (prefix) => {
  stats.invalidations += 1;
  if (redisReady && redisClient) {
    try {
      let cursor = '0';
      do {
        const [nextCursor, keys] = await redisClient.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 100);
        cursor = nextCursor;
        if (keys.length > 0) await redisClient.del(...keys);
      } while (cursor !== '0');
    } catch {
      // fall through
    }
  }

  for (const key of memoryStore.keys()) {
    if (key.startsWith(prefix)) memoryStore.delete(key);
  }
};

const getCacheStatus = () => ({
  mode: redisReady ? 'redis' : 'memory-fallback',
  ...stats,
});

module.exports = {
  initRedis,
  getCache,
  setCache,
  delCacheByPrefix,
  getCacheStatus,
};
