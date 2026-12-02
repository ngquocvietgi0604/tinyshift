import {
  deleteSubscriptionRecord,
  getAllSubscriptionRecords,
  isRedisConfigured,
  saveSubscriptionRecord,
} from './_lib/redis.mjs';
import { getVapidConfig, sendWebPush } from './_lib/webpush.mjs';

function getLocalClock(date, timeZone) {
  let tz = timeZone || 'Asia/Ho_Chi_Minh';
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
  } catch {
    tz = 'Asia/Ho_Chi_Minh';
    parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
  }

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    hour,
    minute,
    totalMinutes: hour * 60 + minute,
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const expectedSecret = (process.env.CRON_SECRET || '').trim();
  if (expectedSecret) {
    const querySecret = typeof req.query?.secret === 'string' ? req.query.secret : '';
    const authHeader = typeof req.headers?.authorization === 'string' ? req.headers.authorization : '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (querySecret !== expectedSecret && bearer !== expectedSecret) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  const vapid = getVapidConfig();
  if (!vapid || !isRedisConfigured()) {
    return res.status(503).json({
      error: 'Push backend chưa cấu hình đủ VAPID hoặc Redis.',
      vapidConfigured: Boolean(vapid),
      redisConfigured: isRedisConfigured(),
    });
  }

  try {
    const entries = await getAllSubscriptionRecords();
    const now = new Date();
    let sent = 0;
    let removed = 0;
    let skipped = 0;
    const errors = [];

    for (const { id, record } of entries) {
      if (!record || !record.enabled || !record.subscription) {
        skipped += 1;
        continue;
      }

      const local = getLocalClock(now, record.timezone);
      const targetMinutes = (Number(record.hour) || 0) * 60 + (Number(record.minute) || 0);
      const diff = local.totalMinutes - targetMinutes;

      // 10-minute grace window so even 1–5 min cron intervals never miss, and only once per local day.
      const isDue = diff >= 0 && diff < 10 && record.lastSentDate !== local.dateKey;
      if (!isDue) {
        skipped += 1;
        continue;
      }

      try {
        await sendWebPush(
          record.subscription,
          {
            title: record.title || 'Nhắc chấm công 🌸',
            body: record.message || 'Đừng quên ghi giờ làm hôm nay nha 🌸',
            url: '/',
          },
          vapid,
        );
        sent += 1;
        await saveSubscriptionRecord(id, {
          ...record,
          lastSentDate: local.dateKey,
        });
      } catch (err) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await deleteSubscriptionRecord(id).catch(() => {});
          removed += 1;
        } else {
          errors.push({ id, error: err?.message || 'Unknown error' });
        }
      }
    }

    return res.status(200).json({
      ok: true,
      checked: entries.length,
      sent,
      skipped,
      removed,
      errors,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Cron execution failed' });
  }
}
