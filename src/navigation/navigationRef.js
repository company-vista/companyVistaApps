import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

const waitForNavigation = (callback, attempt = 0) => {
  if (navigationRef.isReady()) {
    callback();
    return;
  }
  if (attempt >= 60) return;
  setTimeout(() => waitForNavigation(callback, attempt + 1), 150);
};

let lastHandledId = null;
let lastHandledAt = 0;

const getCurrentRole = () => {
  const routeNames = navigationRef.isReady() ? navigationRef.getRootState()?.routeNames ?? [] : [];
  if (routeNames.includes('Admin')) return 'admin';
  if (routeNames.includes('Main')) return 'client';
  return null;
};

export const navigateToNotification = data => {
  const payload = data || {};
  const notificationId = payload.notificationId ? String(payload.notificationId) : null;
  const now = Date.now();
  if (notificationId && notificationId === lastHandledId && now - lastHandledAt < 2000) return;
  if (notificationId) {
    lastHandledId = notificationId;
    lastHandledAt = now;
  }

  waitForNavigation(() => {
    const role = getCurrentRole();
    if (payload.type === 'WHATSAPP_MESSAGE') {
      if (role === 'admin') {
        const conversationId =
          payload.conversationId ||
          payload.clientId ||
          (payload.phone ? `phone:${payload.phone.replace(/[^\d]/g, '')}` : '');
        if (!conversationId) return;
        navigationRef.navigate('Admin', {
          screen: 'AdminMessageScreen',
          params: {
            conversation: {
              id: conversationId,
              clientId: payload.clientId || null,
              clientName: payload.clientName || '',
              clientPhone: payload.phone || '',
            },
          },
        });
      }
      return;
    }
    const payloadWantsAdmin = payload.target === 'admin' || payload.isAdmin === 'true';
    const isAdminTarget = role === 'admin' ? true : role === 'client' ? false : payloadWantsAdmin;
    const screen = isAdminTarget ? 'AdminNotifications' : 'Notifications';
    const params = notificationId ? { notificationId } : {};
    navigationRef.navigate(screen, params);
  });
};
