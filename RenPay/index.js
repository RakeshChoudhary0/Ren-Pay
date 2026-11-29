/**
 * @format
 */

import { AppRegistry } from 'react-native';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import App from './src/App';
import { name as appName } from './app.json';
import { displayNotification } from './src/Extras/Hook/displayNotification';

console.log('Hello');
setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
  console.log('Message handled in the background!', remoteMessage);
  await displayNotification(remoteMessage);
});
AppRegistry.registerComponent(appName, () => App);
