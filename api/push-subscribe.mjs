import {
  deleteSubscriptionRecord,
  getSubscriptionRecord,
  isRedisConfigured,
  saveSubscriptionRecord,
} from './_lib/redis.mjs';
import { hashEndpoint } from './_lib/webpush.mjs';

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!isRedisConfigured()) {
    return res.status(503).json({
      error: 'Chưa cấu hình Upstash Redis trên Vercel (UPSTASH_REDIS_REST_URL / TOKEN).',
    });
  }

  const body = parseBody(req);

  if (req.method === 'DELETE') {
    const endpoint = body.endpoint || body.subscription?.endpoint;
    if (!endpoint) {
      return res.status(400).json({ error: 'Thiếu endpoint.' });
    }
    try {
      await deleteSubscriptionRecord(hashEndpoint(endpoint));
      return res.status(200).json({ ok: true });
    } catch (err) {
      return res.status(500).json({ error: err?.message || 'Redis error' });
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { subscription, enabled, hour, minute, title, message, timezone } = body;
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return res.status(400).json({ error: 'PushSubscription không hợp lệ.' });
  }

  const id = hashEndpoint(subscription.endpoint);

  try {
    if (!enabled) {
      await deleteSubscriptionRecord(id);
      return res.status(200).json({ ok: true, enabled: false });
    }

    const safeHour = Math.max(0, Math.min(23, Number.isFinite(Number(hour)) ? Math.floor(Number(hour)) : 21));
    const safeMinute = Math.max(0, Math.min(59, Number.isFinite(Number(minute)) ? Math.floor(Number(minute)) : 0));
    const safeTitle = typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : 'Nhắc chấm công 🌸';
    const safeMessage =
      typeof message === 'string' && message.trim()
        ? message.trim().slice(0, 240)
        : 'Đừng quên ghi giờ làm hôm nay nha 🌸';
    const safeTz = typeof timezone === 'string' && timezone.trim() ? timezone.trim().slice(0, 64) : 'Asia/Ho_Chi_Minh';

    const existing = await getSubscriptionRecord(id).catch(() => null);
    const sameSchedule = existing && existing.hour === safeHour && existing.minute === safeMinute;

    await saveSubscriptionRecord(id, {
      subscription: {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
        },
      },
      enabled: true,
      hour: safeHour,
      minute: safeMinute,
      title: safeTitle,
      message: safeMessage,
      timezone: safeTz,
      lastSentDate: sameSchedule ? existing.lastSentDate ?? null : null,
      updatedAt: Date.now(),
    });

    return res.status(200).json({ ok: true, enabled: true, id });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Failed to save subscription' });
  }
}
