import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import notifee, { EventType } from '@notifee/react-native';
import {
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
} from '@react-native-firebase/messaging';
import { useAppSelector } from '../../../store/hooks';
import {
  displayPushNotification,
  initializePushNotifications,
} from '../services/pushNotifications';
import {
  registerClientDeviceToken,
  unregisterClientDeviceToken,
} from '../api/notificationsApi';
import { navigateToNotification } from '../../../navigation/navigationRef';

const PushNotificationsProvider = ({ children }) => {
  const { token, isAuthenticated, isRestoring, isAdmin } = useAppSelector(state => state.auth);
  const isDemoToken = typeof token === 'string' && token.startsWith('demo-token');
  // Push sirf client ke liye — admin side push hataya gaya hai.
  const canRegister =
    !isRestoring && isAuthenticated && Boolean(token) && !isDemoToken && !isAdmin;
  const registeredTokenRef = useRef('');
  const registeredAuthTokenRef = useRef('');
  const failedRegistrationKeyRef = useRef('');
  const seenIdsRef = useRef(new Set());

  useEffect(() => {
    if (!canRegister) {
      if (registeredTokenRef.current && registeredAuthTokenRef.current) {
        unregisterClientDeviceToken({
          token: registeredAuthTokenRef.current,
          deviceToken: registeredTokenRef.current,
        }).catch(() => {});
      }
      registeredTokenRef.current = '';
      registeredAuthTokenRef.current = '';
      return undefined;
    }

    let cancelled = false;
    const registrationKey = token;

    const register = async deviceToken => {
      if (!deviceToken || cancelled || registeredTokenRef.current === deviceToken) return;
      if (failedRegistrationKeyRef.current === registrationKey) return;
      const previousToken = registeredTokenRef.current;
      try {
        const result = await registerClientDeviceToken({ token, deviceToken });
        if (cancelled) return;
        if (result && result.isSuccess === false) {
          // Ek baar fail ho gaya to usi auth token ke liye dobara API hit nahi
          // karte — pehle har AppState 'active' par repeat ho raha tha.
          failedRegistrationKeyRef.current = registrationKey;
          console.warn('[push] Device token registration failed:', result.error);
          return;
        }
        registeredTokenRef.current = deviceToken;
        registeredAuthTokenRef.current = token;
        if (previousToken && previousToken !== deviceToken) {
          await unregisterClientDeviceToken({ token, deviceToken: previousToken }).catch(() => {});
        }
      } catch (error) {
        failedRegistrationKeyRef.current = registrationKey;
        console.warn('[push] Device token registration failed:', error?.message || String(error));
      }
    };

    const setup = async () => {
      if (cancelled) return;
      if (registeredTokenRef.current && registeredAuthTokenRef.current === token) return;
      if (failedRegistrationKeyRef.current === registrationKey) return;
      try {
        const deviceToken = await initializePushNotifications();
        await register(deviceToken);
      } catch (error) {
        console.warn('[push] Setup failed:', error?.message || error);
      }
    };

    setup();

    const unsubscribeRefresh = onTokenRefresh(getMessaging(), refreshedToken => {
      register(refreshedToken);
    });

    const unsubscribeMessage = onMessage(getMessaging(), async remoteMessage => {
      const notificationId = remoteMessage?.data?.notificationId;
      if (notificationId && seenIdsRef.current.has(notificationId)) return;
      if (notificationId) {
        seenIdsRef.current.add(notificationId);
        if (seenIdsRef.current.size > 100) {
          const oldestId = seenIdsRef.current.values().next().value;
          seenIdsRef.current.delete(oldestId);
        }
      }
      try {
        await displayPushNotification(remoteMessage);
      } catch (error) {
        console.warn('[push] Unable to display notification:', error?.message || error);
      }
    });

    const unsubscribeOpened = onNotificationOpenedApp(getMessaging(), remoteMessage => {
      navigateToNotification(remoteMessage?.data);
    });

    getInitialNotification(getMessaging())
      .then(remoteMessage => {
        if (remoteMessage?.data) navigateToNotification(remoteMessage.data);
      })
      .catch(() => {});

    const unsubscribeForeground = notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.PRESS) {
        navigateToNotification(detail?.notification?.data);
      }
    });

    const appStateSubscription = AppState.addEventListener('change', state => {
      if (state === 'active') setup();
    });

    return () => {
      cancelled = true;
      unsubscribeRefresh();
      unsubscribeMessage();
      unsubscribeOpened();
      unsubscribeForeground();
      appStateSubscription.remove();
    };
  }, [canRegister, token]);

  return children;
};

export default PushNotificationsProvider;
