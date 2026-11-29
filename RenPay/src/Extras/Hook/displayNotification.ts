// import notifee, { AndroidImportance } from '@notifee/react-native';

// export async function displayNotification(remoteMessage: any) {
//   const channelId = await notifee.createChannel({
//     id: 'default',
//     name: 'Ren Channel',
//     importance: AndroidImportance.HIGH,
//     sound: 'default',
//     vibration: true,
//   });

//   const title =
//     (remoteMessage.data?.title as string) ||
//     remoteMessage.notification?.title ||
//     'New Notification';
//   const body =
//     (remoteMessage.data?.body as string) ||
//     remoteMessage.notification?.body ||
//     '';

//   await notifee.displayNotification({
//     title,
//     body,
//     android: {
//       channelId,
//       smallIcon: 'ic_notification', // Matches @drawable/ic_notification in your Manifest
//       color: '#000000',
//       pressAction: {
//         id: 'default',
//       },
//     },
//   });
// }


// import { AppState } from 'react-native';
// import notifee, { AndroidImportance } from '@notifee/react-native';

// const FOREGROUND_CHANNEL_ID = 'renpay_foreground_silent_v1';
// const BACKGROUND_CHANNEL_ID = 'renpay_background_sound_v1';

// async function ensureChannels() {
//   await notifee.createChannel({
//     id: FOREGROUND_CHANNEL_ID,
//     name: 'In-App Updates (Silent)',
//     importance: AndroidImportance.HIGH,
//     vibration: false,
//   });

//   await notifee.createChannel({
//     id: BACKGROUND_CHANNEL_ID,
//     name: 'Payment Alerts',
//     importance: AndroidImportance.HIGH,
//     sound: 'default',
//     vibration: true,
//   });
// }

// export async function displayNotification(remoteMessage: any) {
//   await ensureChannels();

//   const isForeground = AppState.currentState === 'active';
//   const channelId = isForeground ? FOREGROUND_CHANNEL_ID : BACKGROUND_CHANNEL_ID;

//   const title =
//     (remoteMessage?.data?.title as string) ||
//     remoteMessage?.notification?.title ||
//     'New Notification';
//   const body =
//     (remoteMessage?.data?.body as string) ||
//     remoteMessage?.notification?.body ||
//     '';

//   await notifee.displayNotification({
//     title,
//     body,
//     android: {
//       channelId,
//       smallIcon: 'ic_notification',
//       color: '#000000',
//       ...(isForeground ? {importance: AndroidImportance.HIGH} : { sound: 'default' }),
//       pressAction: {
//         id: 'default',
//       },
//     },
//   });
// }

import { AppState } from 'react-native';
import notifee, { AndroidImportance } from '@notifee/react-native';

const FOREGROUND_CHANNEL_ID = 'renpay_fg_silent_v2';
const BACKGROUND_CHANNEL_ID = 'renpay_bg_alert_v2';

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
    id: 'renpay_silent_v1',
    name: 'Silent Updates',
    importance: AndroidImportance.HIGH,
    vibration: false,
  });

  // Alert channel with sound and heads-up popup
  await notifee.createChannel({
    id: 'renpay_alert_v1',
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
    (remoteMessage?.data?.title as string) ||
    remoteMessage?.notification?.title ||
    'New Notification';
  const body =
    (remoteMessage?.data?.body as string) ||
    remoteMessage?.notification?.body ||
    '';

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
}