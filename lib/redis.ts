import { createClient, type RedisClientType } from 'redis';

const globalForRedis = global as unknown as {
  redis: RedisClientType | undefined;
  redisConnectPromise: Promise<unknown> | undefined;
};

function createRedisClient() {
  // Validate env lazily to avoid build-time crash; use process.env directly with fallback.
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl && process.env.NODE_ENV === "production") {
    console.warn("[Redis] REDIS_URL missing in production");
  }

  const client = createClient({
    // The node-redis client connects to localhost by default when url is
    // undefined, which is fine for local development.
    url: redisUrl,
    socket: {
      connectTimeout: 5000,
      reconnectStrategy: (retries) => Math.min(retries * 100, 3000),
    },
  });

  client.on('error', (err) => {
    if (process.env.NODE_ENV !== 'production') {
      console.log('[Redis Error]', err);
    }
  });

  // Without an error listener the client can crash the process during
  // startup disconnects. Keep one attached permanently.
  client.on('reconnecting', () => {
    if (process.env.NODE_ENV !== 'production') {
      console.log('[Redis] Reconnecting');
    }
  });

  return client;
}

// A single client per process is required in every environment. Hot-reload
// in dev used to keep extra sockets alive; production restarts re-create the
// client per module instance without this singleton.
export const redis = globalForRedis.redis ?? createRedisClient();
globalForRedis.redis = redis;

export async function getRedis() {
  if (redis.isReady) return redis;

  // Deduplicate cold-start connections: a parallel batch of cache lookups
  // should open one socket, not race several connect() calls against the
  // client's "Socket already opened" error.
  if (!globalForRedis.redisConnectPromise) {
    if (redis.isOpen) {
      // Socket already open but handshake still in progress; wait for ready.
      await new Promise<void>((resolve) => {
        if (redis.isReady) return resolve();
        const onReady = () => {
          redis.off('error', onError);
          resolve();
        };
        const onError = () => {
          redis.off('ready', onReady);
          resolve();
        };
        redis.once('ready', onReady);
        redis.once('error', onError);
      });
      return redis;
    }

    globalForRedis.redisConnectPromise = redis
      .connect()
      .then(() => {
        if (process.env.NODE_ENV !== 'production') {
          console.log('[Redis] Connected');
        }
      })
      .finally(() => {
        globalForRedis.redisConnectPromise = undefined;
      });
  }

  await globalForRedis.redisConnectPromise;
  return redis;
}

/**
 * Tear down the shared client for short-lived CLI scripts so pending connects
 * or reconnect timers cannot keep the process alive.
 */
export async function closeRedis(): Promise<void> {
  if (!redis.isOpen) {
    try {
      redis.destroy();
    } catch {
      // Already closed.
    }
    return;
  }
  try {
    await Promise.race([
      redis.close(),
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 1_000);
        timer.unref?.();
      }),
    ]);
  } catch {
    // Fall through to force-destroy below.
  } finally {
    try {
      redis.destroy();
    } catch {
      // Already closed.
    }
  }
}
