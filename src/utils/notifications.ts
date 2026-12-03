import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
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

const LEGACY_CHANNEL_IDS = ['daily-reminder', 'daily-reminder-meow-v1', 'daily-reminder-meow-v2'];
const CHANNEL_ID = 'daily-reminder-meow-v3';
const REMINDER_IDENTIFIER = 'tinyshift-daily-reminder';
const SOUND_FILE = 'audio_notification.wav';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  for (const oldId of LEGACY_CHANNEL_IDS) {
    await Notifications.deleteNotificationChannelAsync(oldId).catch(() => {});
  }
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Nhắc chấm công hằng ngày',
    importance: Notifications.AndroidImportance.MAX,
    sound: SOUND_FILE,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.NOTIFICATION,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
    vibrationPattern: [0, 220, 140, 220],
    lightColor: '#E57A63',
    enableVibrate: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

async function ensurePermission(): Promise<boolean> {
  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return true;
  if (!existing.canAskAgain) return false;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function getPushSupportState(): Promise<{
  state: PushSupportState;
  detail?: string;
}> {
  try {
    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted && !perms.canAskAgain) {
      return {
        state: 'denied',
        detail: 'Quyền thông báo đang bị tắt. Vào Cài đặt điện thoại → Ứng dụng → TinyShift → Thông báo để bật lại nha.',
      };
    }
    return { state: 'ready' };
  } catch {
    return { state: 'ready' };
  }
}

export async function syncReminderPush(reminder: ReminderSettings): Promise<PushActionResult> {
  try {
    // Cancel any existing scheduled reminder first to guarantee no duplicates
    await Notifications.cancelScheduledNotificationAsync(REMINDER_IDENTIFIER).catch(() => {});
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});

    if (!reminder.enabled) {
      return { ok: true, supportState: 'ready', message: 'Đã tắt thông báo hàng ngày' };
    }

    await ensureAndroidChannel();
    const granted = await ensurePermission();
    if (!granted) {
      return {
        ok: false,
        supportState: 'denied',
        message: 'Bạn chưa cho phép thông báo. Vào Cài đặt điện thoại → TinyShift → Thông báo để bật nha!',
      };
    }

    const hour = Math.max(0, Math.min(23, Math.floor(reminder.hour)));
    const minute = Math.max(0, Math.min(59, Math.floor(reminder.minute)));
    const title = reminder.title.trim() || 'Nhắc chấm công 🌸';
    const body = reminder.message.trim() || 'Đến giờ chấm công hôm nay rồi, đừng quên ghi lại nha!';

    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_IDENTIFIER,
      content: {
        title,
        body,
        sound: SOUND_FILE,
        color: '#E57A63',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
      },
    });

    return {
      ok: true,
      supportState: 'ready',
      message: `Đã hẹn thông báo mỗi ngày lúc ${pad2(hour)}:${pad2(minute)} 🔔`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Không thể đặt lịch thông báo trên máy.',
    };
  }
}

export async function sendTestPush(reminder: ReminderSettings): Promise<PushActionResult> {
  try {
    await ensureAndroidChannel();
    const granted = await ensurePermission();
    if (!granted) {
      return {
        ok: false,
        supportState: 'denied',
        message: 'Bạn chưa cho phép quyền thông báo cho TinyShift.',
      };
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: reminder.title.trim() || 'Nhắc chấm công 🌸',
        body: reminder.message.trim() || 'Đến giờ chấm công hôm nay rồi, đừng quên ghi lại nha!',
        sound: SOUND_FILE,
        color: '#E57A63',
      },
      trigger: null,
    });

    return { ok: true, message: 'Đã gửi thử thông báo 🔔' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gửi thử thông báo thất bại.',
    };
  }
}
