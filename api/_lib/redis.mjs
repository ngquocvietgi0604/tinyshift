const HASH_KEY = 'tinyshift:push:subs';

function getRedisCredentials() {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();

  if (!url || !token) return null;
  return { url, token };
}

export function isRedisConfigured() {
  return Boolean(getRedisCredentials());
}

async function redisCommand(command) {
  const creds = getRedisCredentials();
  if (!creds) {
    throw new Error('Upstash Redis / Vercel KV is not configured.');
  }

  const res = await fetch(creds.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${creds.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw new Error(data.error || `Redis HTTP ${res.status}`);
  }
  return data.result;
}

export async function getSubscriptionRecord(id) {
  const raw = await redisCommand(['HGET', HASH_KEY, id]);
  if (!raw) return null;
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
}

export async function saveSubscriptionRecord(id, record) {
  await redisCommand(['HSET', HASH_KEY, id, JSON.stringify(record)]);
}

export async function deleteSubscriptionRecord(id) {
  await redisCommand(['HDEL', HASH_KEY, id]);
}

export async function getAllSubscriptionRecords() {
  const raw = await redisCommand(['HGETALL', HASH_KEY]);
  const out = [];

  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length; i += 2) {
      const id = raw[i];
      const val = raw[i + 1];
      try {
        out.push({ id, record: JSON.parse(val) });
      } catch {
        // Skip malformed entry
      }
    }
  } else if (raw && typeof raw === 'object') {
    for (const [id, val] of Object.entries(raw)) {
      try {
        out.push({ id, record: typeof val === 'string' ? JSON.parse(val) : val });
      } catch {
        // Skip malformed entry
      }
    }
  }

  return out;
}
