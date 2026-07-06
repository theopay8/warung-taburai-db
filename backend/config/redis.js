const redis = require("redis");
require("dotenv").config();

const redisUrl =
  process.env.REDIS_URL || "redis://:taburai2026@localhost:16379";

let client;

async function connectRedis() {
  try {
    client = redis.createClient({
      url: redisUrl,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            console.error("❌ Max Redis reconnection attempts reached");
            return new Error("Max reconnection attempts reached");
          }
          return Math.min(retries * 100, 3000);
        },
      },
    });

    client.on("error", (err) => console.error("Redis Client Error", err));
    client.on("connect", () => console.log("✅ Redis connected successfully"));

    await client.connect();
    return client;
  } catch (error) {
    console.error("❌ Redis connection error:", error);
    process.exit(1);
  }
}

function getRedis() {
  if (!client) {
    throw new Error("Redis not initialized. Call connectRedis() first.");
  }
  return client;
}

// Cache helper functions
async function setCache(key, value, expirySeconds = 3600) {
  const redisClient = getRedis();
  await redisClient.setEx(key, expirySeconds, JSON.stringify(value));
}

async function getCache(key) {
  const redisClient = getRedis();
  const data = await redisClient.get(key);
  return data ? JSON.parse(data) : null;
}

async function deleteCache(key) {
  const redisClient = getRedis();
  await redisClient.del(key);
}

async function invalidatePattern(pattern) {
  const redisClient = getRedis();
  const keys = await redisClient.keys(pattern);
  if (keys.length > 0) {
    await redisClient.del(keys);
  }
}

function closeRedis() {
  if (client) {
    client.quit();
    console.log("Redis connection closed");
  }
}

module.exports = {
  connectRedis,
  getRedis,
  setCache,
  getCache,
  deleteCache,
  invalidatePattern,
  closeRedis,
};
