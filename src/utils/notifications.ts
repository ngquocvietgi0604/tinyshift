import type { ReminderSettings } from '../types';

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

export async function getPushSupportState(): Promise<{
  state: PushSupportState;
  detail?: string;
}> {
  return {
    state: 'unsupported',
    detail: 'Thông báo đẩy nền hiện hỗ trợ trên bản Web / PWA Vercel (Thêm vào màn hình chính).',
  };
}

export async function syncReminderPush(_reminder: ReminderSettings): Promise<PushActionResult> {
  return {
    ok: false,
    supportState: 'unsupported',
    message: 'Thông báo đẩy nền hiện chạy qua Web Push trên bản Vercel PWA.',
  };
}

export async function sendTestPush(_reminder: ReminderSettings): Promise<PushActionResult> {
  return {
    ok: false,
    supportState: 'unsupported',
    message: 'Hãy mở TinyShift bản PWA trên Vercel để gửi thử thông báo đẩy.',
  };
}
