import { AppState } from 'react-native';
import notifee, { AndroidImportance } from '@notifee/react-native';

const FOREGROUND_CHANNEL_ID = 'renpay_silent_v1';
const BACKGROUND_CHANNEL_ID = 'renpay_alert_v1';

const seenMessageIds = new Set<string>();

function isDuplicateMessage(messageId?: string): boolean {
  if (!messageId) return false;
  if (seenMessageIds.has(messageId)) return true;
  seenMessageIds.add(messageId);
  if (seenMessageIds.size > 200) {
    const oldest = seenMessageIds.values().next().value;
    if (oldest) seenMessageIds.delete(oldest);
  }
  return false;
}

async function ensureChannels() {
  await notifee.createChannel({
    id: FOREGROUND_CHANNEL_ID,
    name: 'Silent Updates',
    importance: AndroidImportance.HIGH,
    vibration: false,
  });

  await notifee.createChannel({
    id: BACKGROUND_CHANNEL_ID,
    name: 'Payment Alerts',
    importance: AndroidImportance.HIGH,
    sound: 'default',
    vibration: true,
  });
}

export async function displayNotification(remoteMessage: any) {
  if (isDuplicateMessage(remoteMessage?.messageId)) {
    return;
  }

  await ensureChannels();

  const isForeground = AppState.currentState === 'active';
  const channelId = isForeground
    ? FOREGROUND_CHANNEL_ID
    : BACKGROUND_CHANNEL_ID;

  const title =
    remoteMessage?.data?.title ||
    remoteMessage?.notification?.title ||
    'RenPay Notification';

  const body =
    remoteMessage?.data?.body ||
    remoteMessage?.data?.message ||
    remoteMessage?.notification?.body ||
    'You received an update';

  try {
    await notifee.displayNotification({
      title,
      body,
      android: {
        channelId,
        smallIcon: 'ic_notification',
        color: '#000000',
        ...(isForeground ? {} : { sound: 'default' }),
        pressAction: {
          id: 'default',
        },
      },
    });
  } catch (error) {
    console.error('Failed to display notification with notifee:', error);
  }
}
