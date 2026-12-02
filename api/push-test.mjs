import { getVapidConfig, sendWebPush } from './_lib/webpush.mjs';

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
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const vapid = getVapidConfig();
  if (!vapid) {
    return res.status(503).json({
      error: 'Chưa cấu hình VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY trên Vercel.',
    });
  }

  const body = parseBody(req);
  const { subscription, title, message } = body;
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return res.status(400).json({ error: 'Thiếu PushSubscription.' });
  }

  try {
    await sendWebPush(
      subscription,
      {
        title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : 'TinyShift',
        body:
          typeof message === 'string' && message.trim()
            ? message.trim().slice(0, 240)
            : 'Đừng quên ghi giờ làm hôm nay nha 🌸',
        url: '/',
      },
      vapid,
    );
    return res.status(200).json({ ok: true });
  } catch (err) {
    const status = err?.statusCode === 404 || err?.statusCode === 410 ? 410 : 500;
    return res.status(status).json({ error: err?.message || 'Push send failed' });
  }
}
