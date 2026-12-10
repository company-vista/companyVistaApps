import { font } from '../../../../theme/typography';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../../../../config/api';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { setAdminUnreadMessageCount } from '../../../../store/slices/adminMessagesSlice';
import { useThemeColors, useResolvedThemeMode } from '../../../../theme/colors';
import { fetchAdminConversations, getAdminMessagesError } from '../api/messagesApi';

const formatTime = date => {
  if (!date) return '';
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return '';
  return parsedDate.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getConversationName = conversation =>
  conversation.clientName || conversation.clientPhone || 'Unknown';

const getLastMessageText = lastMessage => {
  const mediaLabels = {
    image: 'Photo',
    document: 'Document',
    video: 'Video',
    audio: 'Audio',
  };
  const mediaLabel = mediaLabels[lastMessage?.mediaType];
  if (!mediaLabel) return lastMessage?.text || 'No messages yet.';

  const mediaName = String(lastMessage.mediaName || '').trim();
  const attachmentText = mediaName
    ? `${mediaLabel}: ${mediaName}`
    : mediaLabel;
  return lastMessage.text
    ? `${attachmentText} · ${lastMessage.text}`
    : attachmentText;
};

const AdminChatListScreen = () => {
  const navigation = useNavigation();
  const colors = useThemeColors();
  const isDark = useResolvedThemeMode() === 'dark';
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const token = useAppSelector(state => state.auth.token);
  const dispatch = useAppDispatch();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [addNumberVisible, setAddNumberVisible] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const loadConversations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminConversations(token);
      setConversations(data);
      dispatch(
        setAdminUnreadMessageCount(
          (data || []).reduce((total, conversation) => total + (Number(conversation.unreadCount) || 0), 0),
        ),
      );
    } catch (loadError) {
      setError(getAdminMessagesError(loadError));
      dispatch(setAdminUnreadMessageCount(0));
    } finally {
      setLoading(false);
    }
  }, [token, dispatch]);

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [loadConversations]),
  );

  useEffect(() => {
    if (!token) return undefined;

    const socket = io(SOCKET_URL, {
      auth: callback => callback({ token }),
      transports: ['websocket'],
    });

    const handleNewMessage = payload => {
      const incoming = payload?.message;
      if (!incoming) {
        loadConversations().catch(() => {});
        return;
      }

      const incomingPhone = payload?.phone ? String(payload.phone).replace(/[^\d]/g, '') : '';
      const incomingClientId = payload?.clientId ? String(payload.clientId) : null;

      setConversations(prev => {
        const index = prev.findIndex(item => {
          const itemId = String(item.id || item.clientId || '');
          if (incomingClientId && itemId === incomingClientId) return true;
          if (incomingPhone && itemId === `phone:${incomingPhone}`) return true;
          return false;
        });

        if (index === -1) {
          loadConversations().catch(() => {});
          return prev;
        }

        const existing = prev[index];
        const updated = {
          ...existing,
          lastMessage: {
            text: incoming.text || '',
            mediaType: incoming.mediaType || null,
            mediaName: incoming.mediaName || '',
            direction: incoming.direction || 'inbound',
            status: incoming.status || existing.lastMessage?.status,
            createdAt: incoming.createdAt || new Date().toISOString(),
          },
          unreadCount:
            incoming.direction === 'inbound'
              ? (Number(existing.unreadCount) || 0) + 1
              : existing.unreadCount,
        };
        const next = [updated, ...prev.filter((_, i) => i !== index)];
        dispatch(
          setAdminUnreadMessageCount(
            next.reduce((total, conversation) => total + (Number(conversation.unreadCount) || 0), 0),
          ),
        );
        return next;
      });
    };

    socket.on('message:new', handleNewMessage);
    return () => {
      socket.off('message:new', handleNewMessage);
      socket.disconnect();
    };
  }, [token, loadConversations, dispatch]);

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const filteredConversations = normalizedSearchQuery
    ? conversations.filter(conversation => {
        const searchableText = [
          conversation.clientName,
          conversation.clientPhone,
          getLastMessageText(conversation.lastMessage),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return searchableText.includes(normalizedSearchQuery);
      })
    : conversations;

  const renderItem = ({ item }) => {
    const name = getConversationName(item);
    return (
      <TouchableOpacity
        style={styles.item}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('AdminMessageScreen', { conversation: item })}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}{name.charAt(1).toUpperCase()}</Text>
        </View>
        <View style={styles.info}>
          <View style={styles.row}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.time}>{formatTime(item.lastMessage?.createdAt)}</Text>
          </View>
          <View style={styles.previewRow}>
            <View
              style={[
                styles.previewContent,
                item.lastMessage?.mediaType === 'document' && styles.documentPreview,
              ]}>
              {item.lastMessage?.mediaType ? (
                <Ionicons
                  name="attach-outline"
                  size={14}
                  color={colors.muted}
                  style={styles.previewAttachmentIcon}
                />
              ) : null}
              <Text style={styles.lastMsg} numberOfLines={1}>
                {item.lastMessage?.direction === 'outbound' ? 'You: ' : ''}
                {getLastMessageText(item.lastMessage)}
              </Text>
            </View>
            {item.unreadCount > 0 ? (
              <View style={[styles.unreadBadge, { backgroundColor: isDark ? colors.primary : colors.palette.hex_1e3a8a }]}>
                <Text style={styles.unreadText}>{item.unreadCount}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const openNewConversation = () => {
    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      setPhoneError('Enter a valid phone number with country code.');
      return;
    }

    const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;
    setPhoneError('');
    setPhoneNumber('');
    setAddNumberVisible(false);
    navigation.navigate('AdminMessageScreen', {
      conversation: {
        id: `phone:${normalizedPhone}`,
        clientName: '',
        clientPhone: `+${normalizedPhone}`,
      },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Start a conversation with a phone number"
          style={styles.addButton}
          activeOpacity={0.75}
          onPress={() => {
            setPhoneError('');
            setAddNumberVisible(true);
          }}>
          <Ionicons name="add" size={24} color={colors.buttonText} />
        </TouchableOpacity>
      </View>
      <View style={[styles.searchBox, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
        <Ionicons name="search-outline" size={18} color={colors.subtle} />
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.inputBackground, color: colors.inputText }]}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search name, phone, message..."
          placeholderTextColor={colors.inputPlaceholder}
          returnKeyType="search"
          accessibilityLabel="Search conversations"
        />
        {searchQuery ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Clear conversation search"
            onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={colors.subtle} />
          </TouchableOpacity>
        ) : null}
      </View>
      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.stateText}>Loading conversations...</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadConversations}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredConversations}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, filteredConversations.length === 0 && styles.emptyList]}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {normalizedSearchQuery ? 'No conversations match your search.' : 'No conversations yet.'}
            </Text>
          }
        />
      )}
      <Modal
        visible={addNumberVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAddNumberVisible(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: colors.backdrop }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={styles.modalTitle}>New conversation</Text>
            <Text style={styles.modalDescription}>Enter the phone number, including country code.</Text>
            <TextInput
              style={[styles.phoneInput, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.inputText }]}
              placeholder="e.g. +91 98765 43210"
              placeholderTextColor={colors.inputPlaceholder}
              value={phoneNumber}
              onChangeText={value => {
                setPhoneNumber(value);
                if (phoneError) setPhoneError('');
              }}
              keyboardType="phone-pad"
              autoFocus
              maxLength={20}
              onSubmitEditing={openNewConversation}
              returnKeyType="go"
            />
            {phoneError ? <Text style={styles.phoneError}>{phoneError}</Text> : null}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.cancelButton, { backgroundColor: colors.sheet }]}
                onPress={() => {
                  setAddNumberVisible(false);
                  setPhoneNumber('');
                  setPhoneError('');
                }}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.startButton, { backgroundColor: colors.buttonBackground }]} onPress={openNewConversation}>
                <Text style={styles.startButtonText}>Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default AdminChatListScreen;

const makeStyles = colors => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: font.xxl,
    fontWeight: '700',
    color: colors.text,
  },
  searchBox: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 12,
    borderWidth: 0.4,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    backgroundColor: colors.inputBackground,
  },
  searchInput: {
    flex: 1,
    backgroundColor: colors.inputBackground,
    color: colors.inputText,
    fontSize: font.md,
    paddingVertical: 8,
    marginLeft: 8,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.buttonBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 0,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: font.lg,
    fontWeight: '500',
    color: colors.accent,
  },
  info: {
    flex: 1,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewContent: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  documentPreview: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  previewAttachmentIcon: {
    marginRight: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    fontSize: font.base,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
    marginRight: 8,
  },
  time: {
    fontSize: font.small,
    color: colors.subtle,
  },
  lastMsg: {
    flex: 1,
    fontSize: font.sm,
    color: colors.muted,
    marginTop: 2,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  unreadText: {
    fontSize: font.xs,
    fontWeight: '700',
    color: colors.buttonText,
  },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  stateText: {
    marginTop: 10,
    fontSize: font.bodySmall,
    color: colors.muted,
  },
  errorText: {
    fontSize: font.bodySmall,
    color: colors.danger,
    textAlign: 'center',
  },
  retryText: {
    marginTop: 12,
    color: colors.accent,
    fontSize: font.bodySmall,
    fontWeight: '600',
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyText: {
    color: colors.muted,
    textAlign: 'center',
    fontSize: font.bodySmall,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 20,
  },
  modalTitle: {
    fontSize: font.xl,
    fontWeight: '700',
    color: colors.text,
  },
  modalDescription: {
    marginTop: 6,
    marginBottom: 16,
    fontSize: font.bodySmall,
    color: colors.muted,
  },
  phoneInput: {
    height: 44,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: font.base,
    color: colors.inputText,
  },
  phoneError: {
    marginTop: 7,
    color: colors.danger,
    fontSize: font.sm,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 18,
    gap: 10,
  },
  cancelButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.sheet,
  },
  cancelButtonText: {
    color: colors.text,
    fontSize: font.bodySmall,
    fontWeight: '600',
  },
  startButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.buttonBackground,
  },
  startButtonText: {
    color: colors.buttonText,
    fontSize: font.bodySmall,
    fontWeight: '600',
  },
});
