import { isRedisConfigured } from './_lib/redis.mjs';
import { getVapidConfig } from './_lib/webpush.mjs';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const vapid = getVapidConfig();
  const redisConfigured = isRedisConfigured();

  return res.status(200).json({
    configured: Boolean(vapid && redisConfigured),
    vapidConfigured: Boolean(vapid),
    redisConfigured,
    vapidPublicKey: vapid ? vapid.publicKey : null,
  });
}
