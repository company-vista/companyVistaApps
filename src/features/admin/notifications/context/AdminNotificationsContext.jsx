import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Toast from 'react-native-toast-message';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../../../../config/api';
import { useAppSelector } from '../../../../store/hooks';
import { fetchAdminNotifications } from '../api/adminNotificationsApi';

const AdminNotificationsContext = createContext(null);

const getNotificationId = notification => notification?._id || notification?.id || null;

export function AdminNotificationsProvider({ children }) {
  const { token, isAuthenticated, isAdmin, isRestoring } = useAppSelector(
    state => state.auth,
  );
  const [notifications, setNotifications] = useState([]);
  const seenIdsRef = useRef(new Set());
  const hasConnectedRef = useRef(false);
  const canConnect =
    !isRestoring && isAuthenticated && isAdmin && Boolean(token);

  const applyNotifications = useCallback(list => {
    const next = Array.isArray(list) ? list : [];
    seenIdsRef.current = new Set(next.map(getNotificationId).filter(Boolean));
    setNotifications(next);
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!token) return [];
    const data = await fetchAdminNotifications({ token });
    applyNotifications(data);
    return data;
  }, [token, applyNotifications]);

  useEffect(() => {
    if (!canConnect) {
      seenIdsRef.current = new Set();
      hasConnectedRef.current = false;
      setNotifications([]);
      return;
    }
    loadNotifications().catch(() => {});
  }, [canConnect, loadNotifications]);

  useEffect(() => {
    if (!canConnect) return undefined;

    const socket = io(SOCKET_URL, {
      auth: callback => callback({ token }),
      transports: ['websocket'],
    });

    const handleNewNotification = payload => {
      const notification = payload?.notification || payload;
      const id = getNotificationId(notification);
      if (!id || seenIdsRef.current.has(id)) return;
      seenIdsRef.current.add(id);
      setNotifications(previous => [notification, ...previous]);
      Toast.show({
        type: 'info',
        text1: notification?.title || 'New notification',
        text2: notification?.message || notification?.body || undefined,
      });
    };

    const handleReconnect = () => {
      if (hasConnectedRef.current) {
        loadNotifications().catch(() => {});
        return;
      }
      hasConnectedRef.current = true;
    };

    socket.on('connect', handleReconnect);
    socket.on('notification:new', handleNewNotification);

    return () => {
      socket.off('connect', handleReconnect);
      socket.off('notification:new', handleNewNotification);
      socket.disconnect();
    };
  }, [canConnect, token, loadNotifications]);

  const markNotificationRead = useCallback(id => {
    if (!id) return;
    setNotifications(previous =>
      previous.map(item =>
        getNotificationId(item) === id ? { ...item, isRead: true, read: true } : item,
      ),
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications(previous =>
      previous.map(item => ({ ...item, isRead: true, read: true })),
    );
  }, []);

  const removeNotification = useCallback(id => {
    if (!id) return;
    seenIdsRef.current.delete(id);
    setNotifications(previous =>
      previous.filter(item => getNotificationId(item) !== id),
    );
  }, []);

  const unreadCount = useMemo(
    () =>
      notifications.filter(item => !(item?.isRead ?? item?.read ?? false))
        .length,
    [notifications],
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loadNotifications,
      markNotificationRead,
      markAllNotificationsRead,
      removeNotification,
    }),
    [
      notifications,
      unreadCount,
      loadNotifications,
      markNotificationRead,
      markAllNotificationsRead,
      removeNotification,
    ],
  );

  return (
    <AdminNotificationsContext.Provider value={value}>
      {children}
    </AdminNotificationsContext.Provider>
  );
}

export function useAdminNotifications() {
  const context = useContext(AdminNotificationsContext);
  if (!context) {
    throw new Error(
      'useAdminNotifications must be used within AdminNotificationsProvider',
    );
  }
  return context;
}
