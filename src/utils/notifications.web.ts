import type { ReminderSettings } from '../types';
import { pad2 } from './time';

export type PushSupportState =
  | 'ready'
  | 'needs-home-screen'
  | 'unsupported'
  | 'denied'
  | 'server-unconfigured';

export type PushActionResult = {
  ok: boolean;
  message: string;
  supportState?: PushSupportState;
};

type PushConfigResponse = {
  configured: boolean;
  vapidConfigured?: boolean;
  redisConfigured?: boolean;
  vapidPublicKey: string | null;
};

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isTouchMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return /iPad|iPhone|iPod/.test(ua) || isTouchMac;
}

function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    Boolean(nav.standalone) ||
    Boolean(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function getDeviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh';
  } catch {
    return 'Asia/Ho_Chi_Minh';
  }
}

async function fetchPushConfig(): Promise<PushConfigResponse | null> {
  try {
    const res = await fetch('/api/push-config', { cache: 'no-store' });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as PushConfigResponse;
  } catch {
    return null;
  }
}

async function getReadyRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (!existing) {
      await navigator.serviceWorker.register('/sw.js');
    }
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

async function ensureSubscription(vapidPublicKey: string): Promise<PushSubscription> {
  const reg = await getReadyRegistration();
  if (!reg || !reg.pushManager) {
    throw new Error('Trình duyệt chưa hỗ trợ Service Worker / PushManager.');
  }

  const keyBytes = urlBase64ToUint8Array(vapidPublicKey);
  let sub = await reg.pushManager.getSubscription();

  // If VAPID key changed on server, resubscribe cleanly
  if (sub && sub.options?.applicationServerKey) {
    const existingKey = new Uint8Array(sub.options.applicationServerKey);
    const matches =
      existingKey.length === keyBytes.length &&
      existingKey.every((b, idx) => b === keyBytes[idx]);
    if (!matches) {
      await sub.unsubscribe().catch(() => {});
      sub = null;
    }
  }

  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes,
    });
  }

  return sub;
}

export async function getPushSupportState(): Promise<{
  state: PushSupportState;
  detail?: string;
}> {
  if (typeof window === 'undefined') {
    return { state: 'unsupported' };
  }

  if (isIosDevice() && !isStandalonePwa()) {
    return {
      state: 'needs-home-screen',
      detail: 'Trên iPhone, hãy bấm Chia sẻ → Thêm vào MH chính, rồi mở TinyShift từ icon màn hình chính để bật thông báo đẩy.',
    };
  }

  if (!('serviceWorker' in navigator) || !('Notification' in window) || !('PushManager' in window)) {
    return {
      state: 'unsupported',
      detail: 'Trình duyệt này chưa hỗ trợ Web Push (cần iOS 16.4+ PWA hoặc Chrome / Edge).',
    };
  }

  if (Notification.permission === 'denied') {
    return {
      state: 'denied',
      detail: 'Quyền thông báo đang bị chặn. Vào Cài đặt → Thông báo → TinyShift để bật lại nha.',
    };
  }

  const cfg = await fetchPushConfig();
  if (!cfg || !cfg.configured || !cfg.vapidPublicKey) {
    return {
      state: 'server-unconfigured',
      detail: 'Chưa cấu hình đủ VAPID / Upstash Redis trên Vercel Environment Variables.',
    };
  }

  return { state: 'ready' };
}

export async function syncReminderPush(reminder: ReminderSettings): Promise<PushActionResult> {
  if (typeof window === 'undefined') {
    return { ok: false, message: 'Không hỗ trợ trên môi trường này.' };
  }

  // Turning OFF: cleanly remove from server + browser push subscription
  if (!reminder.enabled) {
    try {
      const reg = await getReadyRegistration();
      const sub = reg?.pushManager ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        await fetch('/api/push-subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription: sub.toJSON(), enabled: false }),
        }).catch(() => {});
        await sub.unsubscribe().catch(() => {});
      }
    } catch {
      // Ignore cleanup errors when disabling
    }
    return { ok: true, message: 'Đã tắt thông báo hàng ngày' };
  }

  // Turning ON or updating schedule/message
  if (isIosDevice() && !isStandalonePwa()) {
    return {
      ok: false,
      supportState: 'needs-home-screen',
      message: 'Trên iPhone cần "Thêm vào MH chính" rồi mở từ màn hình chính mới bật thông báo đẩy được nha!',
    };
  }

  if (!('serviceWorker' in navigator) || !('Notification' in window) || !('PushManager' in window)) {
    return {
      ok: false,
      supportState: 'unsupported',
      message: 'Trình duyệt này chưa hỗ trợ Web Push (cần iOS 16.4+ PWA hoặc Chrome/Edge).',
    };
  }

  // Request permission directly inside user click/tap gesture (required by iOS Safari!)
  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      supportState: 'denied',
      message: 'Bạn chưa cho phép thông báo. Vào Cài đặt → Thông báo → TinyShift để bật nha!',
    };
  }

  const cfg = await fetchPushConfig();
  if (!cfg || !cfg.configured || !cfg.vapidPublicKey) {
    return {
      ok: false,
      supportState: 'server-unconfigured',
      message: 'Server Vercel chưa gắn biến VAPID & Upstash Redis nên chưa đăng ký push được.',
    };
  }

  try {
    const sub = await ensureSubscription(cfg.vapidPublicKey);
    const res = await fetch('/api/push-subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        enabled: true,
        hour: reminder.hour,
        minute: reminder.minute,
        title: reminder.title,
        message: reminder.message,
        timezone: getDeviceTimezone(),
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        message: data.error || 'Không lưu được lịch thông báo lên server.',
      };
    }

    return {
      ok: true,
      supportState: 'ready',
      message: `Đã hẹn thông báo mỗi ngày lúc ${pad2(reminder.hour)}:${pad2(reminder.minute)} 🔔`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Lỗi khi đăng ký thông báo đẩy.',
    };
  }
}

export async function sendTestPush(reminder: ReminderSettings): Promise<PushActionResult> {
  if (typeof window === 'undefined') {
    return { ok: false, message: 'Không hỗ trợ trên môi trường này.' };
  }

  if (isIosDevice() && !isStandalonePwa()) {
    return {
      ok: false,
      supportState: 'needs-home-screen',
      message: 'Hãy mở TinyShift từ icon Màn hình chính (PWA) để nhận thông báo đẩy trên iPhone nha!',
    };
  }

  if (!('serviceWorker' in navigator) || !('Notification' in window)) {
    return { ok: false, message: 'Trình duyệt không hỗ trợ thông báo.' };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      supportState: 'denied',
      message: 'Bạn chưa cấp quyền thông báo cho TinyShift.',
    };
  }

  const cfg = await fetchPushConfig();
  if (cfg?.vapidPublicKey && 'PushManager' in window) {
    try {
      const sub = await ensureSubscription(cfg.vapidPublicKey);
      const res = await fetch('/api/push-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          title: reminder.title,
          message: reminder.message,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        return { ok: true, message: 'Đã gửi thông báo đẩy thử tới máy bạn 🔔' };
      }
      return { ok: false, message: data.error || 'Gửi thử thông báo đẩy thất bại.' };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Lỗi khi gửi thử thông báo.',
      };
    }
  }

  // Fallback local preview when VAPID is not yet configured on Vercel
  try {
    const reg = await getReadyRegistration();
    if (reg) {
      await reg.showNotification(reminder.title || 'TinyShift 🌸', {
        body: reminder.message || 'Đến giờ chấm công hôm nay rồi, đừng quên ghi lại nha!',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: 'tinyshift-test',
      });
      return {
        ok: true,
        supportState: 'server-unconfigured',
        message: 'Đã hiện thử thông báo tại máy (chưa cài VAPID trên Vercel).',
      };
    }
  } catch {
    // fall through
  }

  return {
    ok: false,
    supportState: 'server-unconfigured',
    message: 'Chưa cấu hình VAPID trên Vercel để gửi thử thông báo đẩy.',
  };
}
