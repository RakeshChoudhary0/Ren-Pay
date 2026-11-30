/**
 * @format
 */

import { AppRegistry } from 'react-native';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import notifee, { EventType } from '@notifee/react-native';
import App from './src/App';
import { name as appName } from './app.json';
import { displayNotification } from './src/Extras/Hook/displayNotification';

// 1. Firebase Background Message Handler (MUST be defined at entry point)
const messaging = getMessaging();
setBackgroundMessageHandler(messaging, async remoteMessage => {
  console.log('Message handled in the background!', remoteMessage);
  await displayNotification(remoteMessage);
});

// 2. Notifee Background Event Handler (handles interaction when app is in background/killed)
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.PRESS) {
    console.log('User pressed notification in background', detail.notification);
  }
});

AppRegistry.registerComponent(appName, () => App);
