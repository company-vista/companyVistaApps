import notifee, { AndroidCategory, AndroidImportance, AuthorizationStatus, EventType } from '@notifee/react-native';
import { getMessaging, getToken } from '@react-native-firebase/messaging';
import { Platform } from 'react-native';
import { navigateToNotification } from '../../../navigation/navigationRef';

export const COMPANY_NOTIFICATION_CHANNEL_ID = 'companyvista_notifications_v3';

export async function initializePushNotifications() {
    if (Platform.OS !== 'android') return null;

    await notifee.createChannel({
        id: COMPANY_NOTIFICATION_CHANNEL_ID,
        name: 'Company Vista notifications',
        importance: AndroidImportance.HIGH,
        sound: 'default',
        vibration: true,
    });

    const permission = await notifee.requestPermission();
    if (permission.authorizationStatus === AuthorizationStatus.DENIED) return null;
    return getToken(getMessaging());
}

export async function displayPushNotification(remoteMessage) {
    const data = remoteMessage?.data ?? {};
    const title = remoteMessage?.notification?.title ?? data.title ?? 'Company Vista';
    const body =
        remoteMessage?.notification?.body ??
        data.message ??
        data.body ??
        data.text ??
        data.type ??
        'You have a new notification.';
    if (!String(body).trim()) return;

    await notifee.displayNotification({
        id: data.notificationId || undefined,
        title,
        body: String(body),
        data,
        android: {
            channelId: COMPANY_NOTIFICATION_CHANNEL_ID,
            smallIcon: 'ic_notification',
            importance: AndroidImportance.HIGH,
            category: AndroidCategory.MESSAGE,
            sound: 'default',
            vibration: true,
            pressAction: { id: 'default' },
        },
    });
}

export function registerBackgroundNotificationHandlers() {
  notifee.onBackgroundEvent(async ({ type, detail }) => {
    if (type === EventType.PRESS) {
      navigateToNotification(detail?.notification?.data || {});
    }
  });
}

export { getMessaging };
