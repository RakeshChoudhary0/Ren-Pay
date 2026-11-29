// import { PermissionsAndroid } from 'react-native';

// import {
//   getMessaging,
//   onMessage,
//   onRegistered,
//   register,
// } from '@react-native-firebase/messaging';
// import { useEffect } from 'react';
// import { displayNotification } from './displayNotification';

// const requestUserPermission = async () => {
//   const granted = await PermissionsAndroid.request(
//     PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
//   );

//   if (granted == PermissionsAndroid.RESULTS.GRANTED) {
//     console.log('Notification Permission Granted');
//   } else {
//     console.log('Notification Permission Denied');
//   }
// };

// async function getToken() {
//   try {
//     const messaging = getMessaging();

//     const unsubscribe = onRegistered(messaging, installationId => {
//       console.log('Registered with FID:', installationId);
//     });

//     await register(messaging);
//   } catch (error: any) {
//     console.log('SOME THING HAPPEND IN GET TOKEN FUNCTION :', error.message);
//   }
// }

// export const useNotification = () => {
//   useEffect(() => {
//     requestUserPermission();
//     getToken();

//     const messaging = getMessaging();
//     const unsubscribeOnMessage = onMessage(messaging, async remoteMessage => {
//       console.log('Foreground message received:', remoteMessage);
//       await displayNotification(remoteMessage);
//     });

//     return () => {
//       unsubscribeOnMessage();
//     };
//   }, []);
// };

// import { PermissionsAndroid } from 'react-native';
// import {
//   getMessaging,
//   onMessage,
//   onRegistered,
//   register,
// } from '@react-native-firebase/messaging';
// import { useEffect, useState } from 'react';
// import { displayNotification } from './displayNotification';

// const requestUserPermission = async () => {
//   const granted = await PermissionsAndroid.request(
//     PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
//   );

//   if (granted === PermissionsAndroid.RESULTS.GRANTED) {
//     console.log('Notification Permission Granted');
//   } else {
//     console.log('Notification Permission Denied');
//   }
// };

// export const useNotification = () => {
//   const [fid, setFid] = useState<string | null>(null);
//   useEffect(() => {
//     requestUserPermission();

//     const messaging = getMessaging();

//     // 1. Listen for FID registration
//     const unsubscribeOnRegistered = onRegistered(messaging, installationId => {
//       console.log('Registered with FID:', installationId);
//       setFid(installationId);
//       // Send this installationId to your backend
//     });

//     // 2. Trigger registration
//     register(messaging).catch((error: any) => {
//       console.log('Error registering with FCM:', error.message);
//     });

//     // 3. Listen for foreground messages
//     const unsubscribeOnMessage = onMessage(messaging, async remoteMessage => {
//       console.log('Foreground message received:', remoteMessage);
//       await displayNotification(remoteMessage);
//     });

//     // Clean up both listeners on unmount
//     return () => {
//       unsubscribeOnRegistered();
//       unsubscribeOnMessage();
//     };
//   }, []);

//   return fid;
// };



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

  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );

  if (granted === PermissionsAndroid.RESULTS.GRANTED) {
    console.log('Notification Permission Granted');
  } else {
    console.log('Notification Permission Denied');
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