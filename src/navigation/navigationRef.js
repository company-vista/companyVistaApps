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

export const navigateToNotification = data => {
  const payload = data || {};
  const notificationId = payload.notificationId ? String(payload.notificationId) : null;
  const now = Date.now();
  if (notificationId && notificationId === lastHandledId && now - lastHandledAt < 2000) return;
  if (notificationId) {
    lastHandledId = notificationId;
    lastHandledAt = now;
  }

  const isAdminTarget = payload.target === 'admin' || payload.isAdmin === 'true';
  const screen = isAdminTarget ? 'AdminNotifications' : 'Notifications';
  const params = notificationId ? { notificationId } : {};

  waitForNavigation(() => {
    navigationRef.navigate(screen, params);
  });
};
