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
import {
  registerAdminDeviceToken,
  unregisterAdminDeviceToken,
} from '../../admin/notifications/api/adminNotificationsApi';
import { navigateToNotification } from '../../../navigation/navigationRef';

const registerDeviceToken = ({ token, deviceToken, isAdmin }) =>
  isAdmin
    ? registerAdminDeviceToken({ token, deviceToken })
    : registerClientDeviceToken({ token, deviceToken });

const unregisterDeviceToken = ({ token, deviceToken, isAdmin }) =>
  isAdmin
    ? unregisterAdminDeviceToken({ token, deviceToken })
    : unregisterClientDeviceToken({ token, deviceToken });

const PushNotificationsProvider = ({ children }) => {
  const { token, isAuthenticated, isRestoring, isAdmin } = useAppSelector(state => state.auth);
  const isDemoToken = typeof token === 'string' && token.startsWith('demo-token');
  // Push client aur admin dono ke liye — role ke hisaab se alag endpoint par register karte hain.
  const canRegister = !isRestoring && isAuthenticated && Boolean(token) && !isDemoToken;
  const registeredTokenRef = useRef('');
  const registeredAuthTokenRef = useRef('');
  const registeredRoleRef = useRef(null);
  const failedRegistrationRef = useRef({ key: '', at: 0 });
  const inFlightRegistrationRef = useRef('');
  const seenIdsRef = useRef(new Set());

  const REGISTRATION_RETRY_COOLDOWN_MS = 30000;

  useEffect(() => {
    if (!canRegister) {
      if (registeredTokenRef.current && registeredAuthTokenRef.current) {
        unregisterDeviceToken({
          token: registeredAuthTokenRef.current,
          deviceToken: registeredTokenRef.current,
          isAdmin: registeredRoleRef.current,
        }).catch(() => {});
      }
      registeredTokenRef.current = '';
      registeredAuthTokenRef.current = '';
      registeredRoleRef.current = null;
      failedRegistrationRef.current = { key: '', at: 0 };
      inFlightRegistrationRef.current = '';
      return undefined;
    }

    let cancelled = false;
    const registrationKey = `${token}:${isAdmin ? 'admin' : 'client'}`;

    const register = async deviceToken => {
      if (!deviceToken || cancelled) return;
      const failed = failedRegistrationRef.current;
      if (failed.key === registrationKey && Date.now() - failed.at < REGISTRATION_RETRY_COOLDOWN_MS) return;
      const registrationInFlight = `${token}:${deviceToken}:${isAdmin}`;
      if (inFlightRegistrationRef.current === registrationInFlight) return;
      const sameRegistration =
        registeredTokenRef.current === deviceToken &&
        registeredAuthTokenRef.current === token &&
        registeredRoleRef.current === isAdmin;
      if (sameRegistration) return;
      inFlightRegistrationRef.current = registrationInFlight;
      const previousToken = registeredTokenRef.current;
      const previousAuthToken = registeredAuthTokenRef.current;
      const previousRole = registeredRoleRef.current;
      try {
        const result = await registerDeviceToken({ token, deviceToken, isAdmin });
        if (cancelled) return;
        if (result && result.isSuccess === false) {
          failedRegistrationRef.current = { key: registrationKey, at: Date.now() };
          console.warn('[push] Device token registration failed:', result.error);
          return;
        }
        failedRegistrationRef.current = { key: '', at: 0 };
        registeredTokenRef.current = deviceToken;
        registeredAuthTokenRef.current = token;
        registeredRoleRef.current = isAdmin;
        if (previousToken && (previousToken !== deviceToken || previousAuthToken !== token || previousRole !== isAdmin)) {
          await unregisterDeviceToken({
            token: previousAuthToken,
            deviceToken: previousToken,
            isAdmin: previousRole,
          }).catch(() => {});
        }
      } catch (error) {
        failedRegistrationRef.current = { key: registrationKey, at: Date.now() };
        console.warn('[push] Device token registration failed:', error?.message || String(error));
      } finally {
        if (inFlightRegistrationRef.current === registrationInFlight) {
          inFlightRegistrationRef.current = '';
        }
      }
    };

    const setup = async () => {
      if (cancelled) return;
      if (
        registeredTokenRef.current &&
        registeredAuthTokenRef.current === token &&
        registeredRoleRef.current === isAdmin
      ) return;
      const failed = failedRegistrationRef.current;
      if (failed.key === registrationKey && Date.now() - failed.at < REGISTRATION_RETRY_COOLDOWN_MS) return;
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
  }, [canRegister, token, isAdmin]);

  return children;
};

export default PushNotificationsProvider;
