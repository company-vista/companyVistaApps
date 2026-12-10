import { font } from '../../../../theme/typography';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, FlatList, Image, Keyboard, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import RNFetchBlob from 'react-native-blob-util';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { pick, types } from '@react-native-documents/picker';
import { launchCamera } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../../../../config/api';
import { useAppSelector } from '../../../../store/hooks';
import { useThemeColors } from '../../../../theme/colors';
import {
  fetchAdminConversationThread,
  getAdminMessageMediaUrl,
  getAdminMessagesError,
  sendAdminMediaMessage,
  sendAdminMessage,
} from '../api/messagesApi';

const MIME_TYPES_BY_EXTENSION = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  mp4: 'video/mp4',
  '3gp': 'video/3gpp',
  aac: 'audio/aac',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  amr: 'audio/amr',
  ogg: 'audio/ogg',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
};

const MIN_INPUT_HEIGHT = 44;

const formatFileSize = size => {
  const bytes = Number(size);
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const getAttachmentMimeType = file => {
  if (file.type) return file.type;
  const extension = file.name?.split('.').pop()?.toLowerCase();
  return MIME_TYPES_BY_EXTENSION[extension] || 'application/octet-stream';
};

const supportsAttachmentCaption = file =>
  !String(file?.type || '').toLowerCase().startsWith('audio/');

const getAttachmentExtension = item => {
  const fileName =
    item.fileName || item.filename || item.originalName || item.mediaName || '';
  return fileName.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() || '';
};

const MessageImage = ({ item, conversationId, token }) => {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [viewerVisible, setViewerVisible] = useState(false);
  const isLocalImage =
    typeof item.mediaUrl === 'string' &&
    /^(file|content):\/\//i.test(item.mediaUrl);
  const imageSource = isLocalImage
    ? { uri: item.mediaUrl }
    : {
        uri: getAdminMessageMediaUrl({
          id: conversationId,
          messageId: item._id || item.id,
        }),
        headers: {
          Authorization: `Bearer ${token}`,
          'x-auth-token': token,
        },
      };
  const [hasLoadError, setHasLoadError] = useState(false);

  if (hasLoadError) {
    return (
      <View style={styles.messageImageFallback}>
        <Ionicons name="image-outline" size={22} color={colors.accent} />
        <Text style={styles.messageImageFallbackText}>
          Image unavailable
        </Text>
      </View>
    );
  }

  return (
    <>
      <TouchableOpacity onPress={() => setViewerVisible(true)} activeOpacity={0.9}>
        <Image
          source={imageSource}
          style={styles.messageImage}
          resizeMode="cover"
          onError={() => setHasLoadError(true)}
        />
      </TouchableOpacity>
      <Modal
        visible={viewerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerVisible(false)}>
        <Pressable
          style={styles.imageViewer}
          onPress={() => setViewerVisible(false)}>
          <Image
            source={imageSource}
            style={styles.imageViewerImage}
            resizeMode="contain"
          />
          <Ionicons
            name="close-circle"
            size={34}
            color={colors.palette.hex_ffffff}
            style={styles.imageViewerClose}
          />
        </Pressable>
      </Modal>
    </>
  );
};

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

const getMessageText = item => {
  if (item.text) return item.text;
  if (item.mediaUrl) return '';
  const mediaLabels = {
    image: 'Photo',
    document: 'Document',
    video: 'Video',
    audio: 'Audio',
  };
  return mediaLabels[item.mediaType] || '';
};

const AdminMessageScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const conversation = route.params?.conversation || route.params?.user || {};
  const conversationId = conversation.id || conversation.clientId;
  const conversationName =
    conversation.clientName || conversation.name || conversation.clientPhone || 'Unknown';
  const token = useAppSelector(state => state.auth.token);
  const [message, setMessage] = useState('');
  const [inputHeight, setInputHeight] = useState(MIN_INPUT_HEIGHT);
  const [attachmentSheetVisible, setAttachmentSheetVisible] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState(null);
  const [attachmentCaption, setAttachmentCaption] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [openingMediaId, setOpeningMediaId] = useState(null);
  const keyboardOffset = useRef(new Animated.Value(0)).current;
  const threadListRef = useRef(null);
  const shouldScrollToLatest = useRef(true);
  const conversationIdRef = useRef(conversationId);

  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);

  const renderFormattedMessage = text => {
    const parts = String(text).split(/(\*[^*\n]+\*|_[^_\n]+_)/g);
    return parts.map((part, index) => {
      if (part.startsWith('*') && part.endsWith('*')) {
        return (
          <Text key={index} style={styles.msgTextBold}>
            {part.slice(1, -1)}
          </Text>
        );
      }
      if (part.startsWith('_') && part.endsWith('_')) {
        return (
          <Text key={index} style={styles.msgTextItalic}>
            {part.slice(1, -1)}
          </Text>
        );
      }
      return <Text key={index}>{part}</Text>;
    });
  };

  useEffect(() => {
    let isActive = true;
    shouldScrollToLatest.current = true;
    setLoading(true);
    setError('');
    setMessages([]);
    fetchAdminConversationThread({ id: conversationId, token })
      .then(data => {
        if (isActive) setMessages(data);
      })
      .catch(loadError => {
        if (isActive) setError(getAdminMessagesError(loadError));
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [conversationId, token, refreshKey]);

  useEffect(() => {
    if (!token || !conversationId) return undefined;

    const socket = io(SOCKET_URL, {
      auth: callback => callback({ token }),
      transports: ['websocket'],
    });

    const handleNewMessage = payload => {
      const currentId = String(conversationIdRef.current || '');
      const matchesClient =
        payload?.clientId && String(payload.clientId) === currentId;
      const matchesPhone =
        currentId.startsWith('phone:') &&
        payload?.phone &&
        currentId.slice('phone:'.length) === String(payload.phone).replace(/[^\d]/g, '');
      if (!matchesClient && !matchesPhone) return;

      if (payload?.statusUpdate && payload?.messageId) {
        setMessages(prev =>
          prev.map(item =>
            String(item._id || item.id) === String(payload.messageId)
              ? { ...item, status: payload.statusUpdate }
              : item,
          ),
        );
        return;
      }

      const incoming = payload?.message;
      if (!incoming) return;
      setMessages(prev => {
        const exists = prev.some(item => {
          const sameWaId =
            incoming.whatsappMessageId &&
            item.whatsappMessageId &&
            String(item.whatsappMessageId) === String(incoming.whatsappMessageId);
          const sameId =
            (incoming._id && String(item._id || item.id) === String(incoming._id)) ||
            (incoming.id && String(item._id || item.id) === String(incoming.id));
          return sameWaId || sameId;
        });
        if (exists) return prev;
        shouldScrollToLatest.current = true;
        return [
          ...prev,
          {
            _id: incoming._id || incoming.id || `ws-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            ...incoming,
          },
        ];
      });
    };

    socket.on('message:new', handleNewMessage);
    return () => {
      socket.off('message:new', handleNewMessage);
      socket.disconnect();
    };
  }, [token, conversationId]);

  const openMedia = async item => {
    const messageId = item._id || item.id;
    const mediaUrl = item.remoteMediaUrl || item.mediaUrl;
    const localUri =
      typeof mediaUrl === 'string' && /^(file|content):\/\//i.test(mediaUrl);
    if (localUri && !messageId) {
      try {
        await Linking.openURL(mediaUrl);
      } catch (openError) {
        Alert.alert('Unable to open attachment', getAdminMessagesError(openError));
      }
      return;
    }
    if (!conversationId || !messageId) {
      Alert.alert('Unable to open attachment', 'This attachment is missing its message reference.');
      return;
    }

    setOpeningMediaId(String(messageId));
    try {
      const extension = getAttachmentExtension(item);
      const downloadUrl = getAdminMessageMediaUrl({
        id: conversationId,
        messageId,
      });
      const response = await RNFetchBlob.config({
        fileCache: true,
        ...(extension ? { appendExt: extension } : {}),
      }).fetch(
        'GET',
        downloadUrl,
        {
          Authorization: `Bearer ${token}`,
          'x-auth-token': token,
        },
      );
      const { status, headers } = response.info();
      if (status < 200 || status >= 300) {
        throw new Error(`Unable to download attachment (HTTP ${status}).`);
      }

      const mimeType =
        item.mimeType ||
        item.mimetype ||
        MIME_TYPES_BY_EXTENSION[extension] ||
        headers?.['content-type'] ||
        'application/octet-stream';
      if (Platform.OS === 'android') {
        await RNFetchBlob.android.actionViewIntent(
          response.path(),
          mimeType,
        );
      } else {
        await RNFetchBlob.ios.openDocument(response.path());
      }
    } catch (openError) {
      Alert.alert('Unable to open attachment', getAdminMessagesError(openError));
    } finally {
      setOpeningMediaId(null);
    }
  };

  const scrollToLatest = (animated = true) => {
    requestAnimationFrame(() => {
      threadListRef.current?.scrollToEnd({ animated });
    });
  };

  const appendMessage = newMessage => {
    shouldScrollToLatest.current = true;
    setMessages(prev => [...prev, newMessage]);
  };

  useEffect(() => {
    if (!shouldScrollToLatest.current || messages.length === 0) return;
    scrollToLatest(true);
  }, [messages.length]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, event => {
      keyboardOffset.stopAnimation();
      Animated.timing(keyboardOffset, {
        toValue: event.endCoordinates.height,
        duration: Platform.OS === 'ios' ? event.duration ?? 250 : 200,
        useNativeDriver: false,
      }).start(() => {
        scrollToLatest(true);
      });
    });
    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      keyboardOffset.stopAnimation();
      Animated.timing(keyboardOffset, {
        toValue: 0,
        duration: Platform.OS === 'ios' ? 200 : 0,
        useNativeDriver: false,
      }).start();
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [keyboardOffset]);

  const sendMessage = async () => {
    const text = message.trim();
    if (!text || !conversationId) return;

    const optimisticId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const optimisticMessage = {
      _id: optimisticId,
      clientId: conversationId,
      direction: 'outbound',
      text,
      status: 'sending',
      createdAt: new Date().toISOString(),
    };

    shouldScrollToLatest.current = true;
    setMessages(prev => [...prev, optimisticMessage]);
    setMessage('');
    setInputHeight(MIN_INPUT_HEIGHT);
    setError('');
    try {
      const sentMessage = await sendAdminMessage({ id: conversationId, text, token });
      setMessages(prev => prev.map(item => (item._id === optimisticId ? sentMessage : item)));
    } catch (sendError) {
      const failedMessage = sendError?.response?.data?.data;
      shouldScrollToLatest.current = true;
      setMessages(prev =>
        prev.map(item =>
          item._id === optimisticId
            ? failedMessage || { ...item, status: 'failed' }
            : item,
        ),
      );
      const errorMessage = getAdminMessagesError(sendError);
      setError(errorMessage);
      Alert.alert('Message not sent', errorMessage);
    }
  };

  const sendAttachment = async () => {
    if (sending || !conversationId) return;

    try {
      const selectedFiles = await pick({
        type: [
          types.images,
          types.video,
          types.audio,
          types.pdf,
          types.doc,
          types.docx,
          types.xls,
          types.xlsx,
          types.ppt,
          types.pptx,
          types.plainText,
        ],
        allowMultiSelection: false,
      });
      const selectedFile = selectedFiles?.[0];
      if (!selectedFile?.uri) return;
      const file = {
        uri: selectedFile.uri,
        name: selectedFile.name,
        type: getAttachmentMimeType(selectedFile),
        size: selectedFile.size,
      };
      setPendingAttachment(file);
      setAttachmentCaption(supportsAttachmentCaption(file) ? message : '');
    } catch (sendError) {
      if (
        sendError?.code === 'DOCUMENT_PICKER_CANCELED' ||
        sendError?.code === 'user_cancelled'
      ) {
        return;
      }
      const failedMessage = sendError?.response?.data?.data;
      if (failedMessage) {
        appendMessage(failedMessage);
      }
      const errorMessage = getAdminMessagesError(sendError);
      setError(errorMessage);
      Alert.alert('Attachment not sent', errorMessage);
    }
  };

  const sendMediaFile = async (file, caption = '') => {
    if (sending || !conversationId) return;
    setSending(true);
    try {
      const sentMessage = await sendAdminMediaMessage({
        id: conversationId,
        file,
        caption,
        token,
      });
      appendMessage({
        ...sentMessage,
        mediaSize: file.size,
        mediaUrl: file.uri,
        remoteMediaUrl: sentMessage.mediaUrl,
      });
      setError('');
      return true;
    } catch (sendError) {
      const failedMessage = sendError?.response?.data?.data;
      if (failedMessage) {
        appendMessage({ ...failedMessage, mediaSize: file.size });
      }
      const errorMessage = getAdminMessagesError(sendError);
      setError(errorMessage);
      Alert.alert('Attachment not sent', errorMessage);
      return false;
    } finally {
      setSending(false);
    }
  };

  const sendPendingAttachment = async () => {
    if (!pendingAttachment || sending || !conversationId) return;
    const sent = await sendMediaFile(pendingAttachment, attachmentCaption);
    if (!sent) return;

    if (supportsAttachmentCaption(pendingAttachment)) {
      setMessage('');
      setInputHeight(MIN_INPUT_HEIGHT);
    }
    setPendingAttachment(null);
    setAttachmentCaption('');
  };

  const closeAttachmentPreview = () => {
    if (sending) return;
    if (pendingAttachment && supportsAttachmentCaption(pendingAttachment)) {
      setMessage(attachmentCaption);
    }
    setPendingAttachment(null);
    setAttachmentCaption('');
  };

  const captureAndSendPhoto = async () => {
    setAttachmentSheetVisible(false);
    try {
      const result = await launchCamera({
        mediaType: 'photo',
        quality: 0.9,
        saveToPhotos: false,
      });
      if (result.didCancel) return;
      if (result.errorCode) {
        throw new Error(result.errorMessage || 'Unable to open the camera.');
      }
      const photo = result.assets?.[0];
      if (!photo?.uri) return;
      const file = {
        uri: photo.uri,
        name: photo.fileName || `message-photo-${Date.now()}.jpg`,
        type: photo.type || 'image/jpeg',
        size: photo.fileSize,
      };
      setPendingAttachment(file);
      setAttachmentCaption(message);
    } catch (cameraError) {
      Alert.alert('Camera unavailable', getAdminMessagesError(cameraError));
    }
  };

  const getTickState = item => {
    if (item.status === 'failed') return { icon: 'alert-circle-outline', color: colors.danger, label: 'failed to send' };
    const status = String(item.status || '').toLowerCase();
    if (status === 'sending') return { icon: 'time-outline', color: colors.muted, label: 'sending' };
    if (item.readAt || item.seenAt || item.isRead || status === 'read' || status === 'seen') {
      return { icon: 'checkmark-done', color: colors.palette.hex_3b82f6 };
    }
    if (item.deliveredAt || item.isDelivered || status === 'delivered') {
      return { icon: 'checkmark-done', color: colors.muted };
    }
    return { icon: 'checkmark', color: colors.muted };
  };

  const renderItem = ({ item }) => {
    const isAdmin = item.direction === 'outbound';
    const mediaLabel = item.mediaType
      ? item.mediaType.charAt(0).toUpperCase() + item.mediaType.slice(1)
      : 'File';
    const mediaIcon =
      item.mediaType === 'video'
        ? 'videocam-outline'
        : item.mediaType === 'audio'
          ? 'musical-notes-outline'
          : 'document-text-outline';
    const isOpening = openingMediaId === String(item._id || item.id);
    const attachmentSize =
      item.mediaType === 'document'
        ? formatFileSize(item.mediaSize ?? item.fileSize ?? item.size)
        : '';
    const tick = isAdmin ? getTickState(item) : null;
    return (
      <View style={[styles.msgRow, isAdmin ? styles.msgRowRight : styles.msgRowLeft]}>
        <View style={[styles.bubble, isAdmin ? styles.bubbleAdmin : styles.bubbleUser]}>
          {item.mediaType === 'image' ? (
            <MessageImage
              item={item}
              conversationId={conversationId}
              token={token}
            />
          ) : null}
          {item.mediaType &&
          item.mediaType !== 'image' &&
          (item.mediaUrl || item.remoteMediaUrl) ? (
            <TouchableOpacity
              onPress={() => openMedia(item)}
              style={[styles.attachmentCard, isOpening && styles.attachmentCardDisabled]}
              disabled={isOpening}
              accessibilityRole="button"
              accessibilityLabel={`Open ${item.mediaName || mediaLabel}`}>
              <View style={styles.attachmentIcon}>
                <Ionicons name={mediaIcon} size={21} color={colors.accent} />
              </View>
              <View style={styles.attachmentInfo}>
                <Text style={styles.attachmentName} numberOfLines={1}>
                  {item.mediaName || `${mediaLabel} attachment`}
                </Text>
                <Text style={styles.attachmentHint} numberOfLines={1}>
                  {isOpening
                    ? 'Opening...'
                    : `${mediaLabel}${attachmentSize ? ` · ${attachmentSize}` : ''} · Tap to open`}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.subtle} />
            </TouchableOpacity>
          ) : null}
          {getMessageText(item) ? (
            <Text style={[styles.msgText, isAdmin ? styles.msgTextAdmin : styles.msgTextUser]}>
              {renderFormattedMessage(getMessageText(item))}
            </Text>
          ) : null}
          <View style={styles.msgMeta}>
            <Text style={[styles.msgTime, isAdmin ? styles.msgTimeAdmin : styles.msgTimeUser]}>
              {formatTime(item.createdAt)}
              {tick?.label ? ` · ${tick.label}` : ''}
            </Text>
            {tick ? <Ionicons name={tick.icon} size={14} color={tick.color} style={styles.msgTick} /> : null}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <View style={styles.avatarSmall}>
            <Text style={styles.avatarSmallText}>{[conversationName.charAt(0).toUpperCase(), conversationName.charAt(1).toUpperCase()]}</Text>
          </View>
          <Text style={styles.headerName} numberOfLines={1}>
            {conversationName}
          </Text>
        </View>
      </View>
      <View style={styles.keyboardWrap}>
        {loading ? (
          <View style={styles.state}>
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.stateText}>Loading messages...</Text>
          </View>
        ) : error && messages.length === 0 ? (
          <View style={styles.state}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => setRefreshKey(value => value + 1)}>
              <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            ref={threadListRef}
            data={messages}
            keyExtractor={item => String(item._id || item.id)}
            renderItem={renderItem}
            style={styles.messageList}
            contentContainerStyle={styles.chatList}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => {
              scrollToLatest(false);
            }}
            ListEmptyComponent={<Text style={styles.emptyText}>No messages yet.</Text>}
          />
        )}
          <Animated.View
            style={[
              styles.inputPanel,
              {
                paddingBottom: Math.max(insets.bottom - 4, 0),
                marginBottom: keyboardOffset,
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
              },
            ]}>
          <View style={styles.inputRow}>
            <TouchableOpacity
              style={[styles.attachBtn, sending && styles.sendBtnDisabled]}
              onPress={() => setAttachmentSheetVisible(true)}
              disabled={sending || !conversationId}
              accessibilityRole="button"
              accessibilityLabel="Open attachment options">
              <Ionicons name="attach" size={22} color={colors.accent} />
            </TouchableOpacity>
            <TextInput
              placeholder="Type a message..."
              placeholderTextColor={colors.inputPlaceholder}
              value={message}
              onChangeText={value => {
                if (sending) return;
                setMessage(value);
              }}
              onContentSizeChange={event => {
                setInputHeight(Math.max(
                  MIN_INPUT_HEIGHT,
                  event.nativeEvent.contentSize.height,
                ));
              }}
              multiline
              submitBehavior="newline"
              returnKeyType="default"
              textAlignVertical="top"
              scrollEnabled={false}
              style={[
                styles.input,
                {
                  height: inputHeight,
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.inputBorder,
                  color: colors.inputText,
                },
              ]}
            />
            {message.trim() ? (
              <TouchableOpacity
                style={[
                  styles.sendBtn,
                  (!conversationId || !message.trim()) && styles.sendBtnDisabled,
                ]}
                onPress={sendMessage}
                disabled={!conversationId || !message.trim()}
                accessibilityRole="button"
                accessibilityLabel="Send message">
                <Ionicons name="send" size={20} color={colors.buttonText} />
              </TouchableOpacity>
            ) : (
              <View
                style={[styles.sendBtn, styles.micBtn]}
                accessible
                accessibilityRole="image"
                accessibilityLabel="Microphone">
                <Ionicons name="mic" size={20} color={colors.accent} />
              </View>
            )}
          </View>
          <Text style={styles.formatHint}>
            Use *text* for bold, _text_ for italic
          </Text>
        </Animated.View>
      </View>
      <Modal
        visible={attachmentSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAttachmentSheetVisible(false)}>
        <View style={styles.attachmentModal}>
          <Pressable
            style={[styles.attachmentBackdrop, { backgroundColor: colors.backdrop }]}
            onPress={() => setAttachmentSheetVisible(false)}
            accessibilityRole="button"
            accessibilityLabel="Close attachment options"
          />
          <View
            style={[
              styles.attachmentSheet,
              {
                paddingBottom: Math.max(insets.bottom, 16),
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
            <Text style={styles.sheetTitle}>Share</Text>
            <View style={styles.attachmentOptions}>
              <TouchableOpacity
                style={styles.attachmentOption}
                onPress={() => {
                  setAttachmentSheetVisible(false);
                  sendAttachment();
                }}
                accessibilityRole="button"
                accessibilityLabel="Choose a file">
                <View style={[styles.attachmentOptionIcon, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
                  <Ionicons name="document-outline" size={24} color={colors.accent} />
                </View>
                <Text style={styles.attachmentOptionLabel}>Files</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.attachmentOption}
                onPress={captureAndSendPhoto}
                disabled={sending}
                accessibilityRole="button"
                accessibilityLabel="Take and send a photo">
                <View style={[styles.attachmentOptionIcon, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
                  <Ionicons name="camera-outline" size={24} color={colors.accent} />
                </View>
                <Text style={styles.attachmentOptionLabel}>Camera</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={Boolean(pendingAttachment)}
        transparent
        animationType="slide"
        onRequestClose={closeAttachmentPreview}>
        <KeyboardAvoidingView
          style={styles.attachmentPreviewModal}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable
            style={[styles.attachmentBackdrop, { backgroundColor: colors.backdrop }]}
            onPress={closeAttachmentPreview}
            accessibilityRole="button"
            accessibilityLabel="Close attachment preview"
          />
          {pendingAttachment ? (
            <View
              style={[
                styles.attachmentPreviewSheet,
                {
                  paddingBottom: Math.max(insets.bottom, 16),
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}>
              <View style={styles.attachmentPreviewHeader}>
                <Text style={styles.attachmentPreviewTitle}>Send attachment</Text>
                <TouchableOpacity
                  onPress={closeAttachmentPreview}
                  disabled={sending}
                  accessibilityRole="button"
                  accessibilityLabel="Close attachment preview">
                  <Ionicons name="close" size={24} color={colors.muted} />
                </TouchableOpacity>
              </View>
              <View style={[styles.attachmentPreviewFile, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
                {String(pendingAttachment.type || '').startsWith('image/') ? (
                  <Image
                    source={{ uri: pendingAttachment.uri }}
                    style={styles.attachmentPreviewImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[styles.attachmentPreviewFileIcon, { backgroundColor: colors.accentSoft }]}>
                    <Ionicons
                      name={String(pendingAttachment.type || '').startsWith('audio/') ? 'musical-notes-outline' : 'document-text-outline'}
                      size={28}
                      color={colors.accent}
                    />
                  </View>
                )}
                <View style={styles.attachmentPreviewFileInfo}>
                  <Text style={styles.attachmentPreviewFileName} numberOfLines={2}>
                    {pendingAttachment.name || 'Attachment'}
                  </Text>
                  {pendingAttachment.size != null ? (
                    <Text style={styles.attachmentPreviewFileSize}>
                      {formatFileSize(pendingAttachment.size)}
                    </Text>
                  ) : null}
                </View>
              </View>
              {supportsAttachmentCaption(pendingAttachment) ? (
                <TextInput
                  style={[
                    styles.attachmentCaptionInput,
                    {
                      backgroundColor: colors.inputBackground,
                      borderColor: colors.inputBorder,
                      color: colors.inputText,
                    },
                  ]}
                  placeholder="Add a caption..."
                  placeholderTextColor={colors.inputPlaceholder}
                  value={attachmentCaption}
                  onChangeText={setAttachmentCaption}
                  multiline
                  maxLength={1000}
                  editable={!sending}
                  textAlignVertical="top"
                  accessibilityLabel="Attachment caption"
                />
              ) : (
                <Text style={styles.attachmentAudioNote}>
                  WhatsApp audio files do not support captions.
                </Text>
              )}
              <View style={styles.attachmentPreviewActions}>
                <TouchableOpacity
                  style={[styles.attachmentCancelButton, { borderColor: colors.border }]}
                  onPress={closeAttachmentPreview}
                  disabled={sending}
                  accessibilityRole="button">
                  <Text style={styles.attachmentCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.attachmentSendButton, { backgroundColor: colors.buttonBackground }, sending && styles.sendBtnDisabled]}
                  onPress={sendPendingAttachment}
                  disabled={sending || !conversationId}
                  accessibilityRole="button"
                  accessibilityLabel="Send attachment">
                  {sending ? (
                    <ActivityIndicator size="small" color={colors.buttonText} />
                  ) : (
                    <>
                      <Ionicons name="send" size={17} color={colors.buttonText} />
                      <Text style={[styles.attachmentSendText, { color: colors.buttonText }]}>Send</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

export default AdminMessageScreen;

const makeStyles = colors => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardWrap: {
    flex: 1,
  },
  messageList: {
    flex: 1,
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
  emptyText: {
    color: colors.muted,
    textAlign: 'center',
    fontSize: font.bodySmall,
    marginTop: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  backText: {
    fontSize: font.xxl,
    color: colors.text,
  },
  headerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarSmall: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarSmallText: {
    fontSize: font.base,
    fontWeight: '700',
    color: colors.accent,
  },
  headerName: {
    fontSize: font.md,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  chatList: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexGrow: 1,
  },
  msgRow: {
    marginBottom: 10,
    flexDirection: 'row',
  },
  msgRowLeft: {
    justifyContent: 'flex-start',
  },
  msgRowRight: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '75%',
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  bubbleUser: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopLeftRadius: 4,
  },
  bubbleAdmin: {
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopRightRadius: 4,
  },
  messageImage: {
    width: 200,
    height: 140,
    borderRadius: 8,
    marginBottom: 4,
    backgroundColor: colors.surfaceAlt,
  },
  messageImageFallback: {
    width: 200,
    minHeight: 80,
    borderRadius: 8,
    marginBottom: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  messageImageFallbackText: {
    color: colors.muted,
    fontSize: font.caption,
    textAlign: 'center',
  },
  imageViewer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.palette.hex_000000,
  },
  imageViewerImage: {
    width: '100%',
    height: '100%',
  },
  imageViewerClose: {
    position: 'absolute',
    top: 48,
    right: 20,
  },
  attachmentCard: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginBottom: 4,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  attachmentCardDisabled: {
    opacity: 0.65,
  },
  attachmentIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: colors.accentSoft,
  },
  attachmentInfo: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: 8,
  },
  attachmentName: {
    color: colors.text,
    fontSize: font.xs,
    fontWeight: '700',
  },
  attachmentHint: {
    color: colors.muted,
    fontSize: font.tiny,
    marginTop: 2,
  },
  msgText: {
    fontSize: font.bodySmall,
    fontWeight: '400',
  },
  msgTextUser: {
    color: colors.text,
  },
  msgTextAdmin: {
    color: colors.text,
  },
  msgMeta: {
    marginTop: 4,
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  msgTime: {
    fontSize: font.caption,
  },
  msgTick: {
    marginLeft: 2,
  },
  msgTimeUser: {
    color: colors.subtle,
  },
  msgTimeAdmin: {
    color: colors.muted,
  },
  inputPanel: {
    paddingHorizontal: 12,
    paddingTop: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: colors.inputBackground,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: font.lg,
    color: colors.inputText,
  },
  formatHint: {
    marginTop: 2,
    marginBottom: 4,
    marginLeft: 48,
    fontSize: font.caption,
    color: colors.muted,
  },
  msgTextBold: {
    fontWeight: '900',
  },
  msgTextItalic: {
    fontStyle: 'italic',
  },
  attachBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.sheet,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.buttonBackground,
    borderRadius: 28,
    transform: [{ rotate: '-23deg' }],
  },
  micBtn: {
    backgroundColor: colors.sheet,
    borderWidth: 1,
    borderColor: colors.border,
    transform: [{ rotate: '0deg' }],
  },
  attachmentModal: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  attachmentBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.backdrop,
  },
  attachmentSheet: {
    paddingTop: 10,
    paddingHorizontal: 20,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  attachmentPreviewModal: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  attachmentPreviewSheet: {
    paddingTop: 18,
    paddingHorizontal: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
  },
  attachmentPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  attachmentPreviewTitle: {
    color: colors.text,
    fontSize: font.md,
    fontWeight: '600',
  },
  attachmentPreviewFile: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    marginBottom: 14,
  },
  attachmentPreviewImage: {
    width: 68,
    height: 68,
    borderRadius: 10,
    marginRight: 12,
  },
  attachmentPreviewFileIcon: {
    width: 68,
    height: 68,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  attachmentPreviewFileInfo: {
    flex: 1,
  },
  attachmentPreviewFileName: {
    color: colors.text,
    fontSize: font.bodySmall,
    fontWeight: '600',
  },
  attachmentPreviewFileSize: {
    marginTop: 4,
    color: colors.muted,
    fontSize: font.caption,
  },
  attachmentCaptionInput: {
    minHeight: 76,
    maxHeight: 130,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: font.bodySmall,
  },
  attachmentAudioNote: {
    color: colors.muted,
    fontSize: font.caption,
    paddingVertical: 12,
  },
  attachmentPreviewActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  attachmentCancelButton: {
    minWidth: 90,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 18,
  },
  attachmentCancelText: {
    color: colors.text,
    fontSize: font.bodySmall,
    fontWeight: '600',
  },
  attachmentSendButton: {
    minWidth: 110,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 24,
    paddingHorizontal: 18,
  },
  attachmentSendText: {
    fontSize: font.bodySmall,
    fontWeight: '600',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: 16,
  },
  sheetTitle: {
    color: colors.text,
    fontSize: font.md,
    fontWeight: '600',
    marginBottom: 20,
  },
  attachmentOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  attachmentOption: {
    alignItems: 'center',
    width: 80,
    marginBottom: 12,
  },
  attachmentOptionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  attachmentOptionLabel: {
    color: colors.text,
    fontSize: font.caption,
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
  sendText: {
    color: colors.buttonText,
    fontSize: font.bodySmall,
    fontWeight: '600',
  },
});
