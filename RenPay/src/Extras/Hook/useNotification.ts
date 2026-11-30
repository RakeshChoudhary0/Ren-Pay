import { PermissionsAndroid, Platform } from 'react-native';
import {
  getMessaging,
  onMessage,
  onRegistered,
  register,
} from '@react-native-firebase/messaging';
import { useEffect, useState } from 'react';
import { displayNotification } from './displayNotification';

let hasForegroundMessageListener = false;

const requestUserPermission = async () => {
  if (Platform.OS !== 'android') return;

  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );

    if (granted === PermissionsAndroid.RESULTS.GRANTED) {
      console.log('Notification Permission Granted');
    } else {
      console.log('Notification Permission Denied');
    }
  } catch (error) {
    console.log('Permission request error:', error);
  }
};

export const useNotification = () => {
  const [fid, setFid] = useState<string | null>(null);

  useEffect(() => {
    requestUserPermission();

    const messaging = getMessaging();

    const unsubscribeOnRegistered = onRegistered(messaging, installationId => {
      console.log('Registered with FID:', installationId);
      setFid(installationId);
    });

    register(messaging).catch((error: any) => {
      console.log('Error registering with FCM:', error.message);
    });

    let ownsForegroundListener = false;
    let unsubscribeOnMessage = () => {};

    if (!hasForegroundMessageListener) {
      hasForegroundMessageListener = true;
      ownsForegroundListener = true;
      unsubscribeOnMessage = onMessage(messaging, async remoteMessage => {
        console.log('Foreground message received:', remoteMessage);
        await displayNotification(remoteMessage);
      });
    }

    return () => {
      unsubscribeOnRegistered();
      if (ownsForegroundListener) {
        unsubscribeOnMessage();
        hasForegroundMessageListener = false;
      }
    };
  }, []);

  return fid;
};
