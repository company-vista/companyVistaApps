import { font } from '../../../../../theme/typography';
import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Toast from 'react-native-toast-message';
import { useThemeColors, themePalette, makeThemeStyles } from '../../../../../theme/colors';
import BackButton from '../../../../../components/buttons/BackButton';
import { s } from '../../../../../theme/responsive';
import { useAppSelector } from '../../../../../store/hooks';
import { requestQuoteChange } from './api/quoteApi';

const RequestChangesScreen = ({ onBackPress, companyId: companyIdProp = null, quote = null }) => {
  const colors = useThemeColors();
  const isLight = colors.mode === 'light';
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const user = useAppSelector(s => s.auth.user);
  const token = useAppSelector(s => s.auth.token);
  const pendingOrder = useAppSelector(s => s.auth.pendingOrderData);
  const displayName = user?.name || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email?.split('@')[0] || 'You';
  const initials = displayName.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'YO';
  const [selectedCategory, setSelectedCategory] = useState('Pricing');
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([]);

  const categories = ['Pricing', 'Scope of services', 'Timeline', 'Entity type', 'Shareholder setup', 'Something else'];
  // companyId priority: prop -> quote -> pendingOrder -> user companies
  const companyId = companyIdProp || quote?.companyId || pendingOrder?.companyId || user?.companies?.[0]?._id || user?.companies?.[0]?.id || null;
  // clientId priority: pendingOrder.clientId -> user._id/id -> quote sender
  // backend requires clientId; fallback to demo id so dummy flow still works (API will return 404/403 but UI shows optimistic reply)
  const clientId =
    pendingOrder?.clientId ||
    user?._id ||
    user?.id ||
    user?.userId ||
    user?.clientId ||
    quote?.clientId ||
    user?.companies?.[0]?.clientId ||
    null;

  const handleSend = async () => {
    if (!inputText.trim()) {
      Toast.show({ type: 'error', text1: 'Please enter message' });
      return;
    }
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const messageText = inputText.trim();
    const userMsg = { id: Date.now(), type: 'user', name: displayName, text: messageText, time: `Today, ${now}` };

    // if companyId/clientId missing -> save locally, no dummy agent reply
    if (!companyId || !clientId) {
      setMessages(prev => [...prev, userMsg]);
      setInputText('');
      Toast.show({ type: 'info', text1: 'Demo mode', text2: 'Message saved locally (backend ids missing)' });
      return;
    }

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setSending(true);
    try {
      const res = await requestQuoteChange({
        companyId,
        token,
        clientId,
        text: messageText,
        reasons: selectedCategory ? [selectedCategory] : [],
      });
      if (res.isSuccess) {
        Toast.show({ type: 'success', text1: res.message || 'Message sent successfully' });
        // only show real server reply if available - no dummy fallback
        const replyText = res.data?.reply || res.data?.message || res.data?.quote?.messages?.slice(-1)?.[0]?.text;
        if (replyText) {
          const reply = { id: Date.now() + 1, type: 'agent', name: 'Anita Desai', text: replyText, time: `Today, ${now}` };
          setMessages(prev => [...prev, reply]);
        }
      } else {
        Toast.show({ type: 'error', text1: res.error || 'Failed to send message' });
      }
    } catch (err) {
      Toast.show({ type: 'error', text1: err?.message || 'Network error' });
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <StatusBar barStyle={isLight ? 'dark-content' : 'light-content'} backgroundColor={colors.background} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <BackButton onPress={onBackPress} />
          <View style={styles.headerTitleWrap}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.title, styles.headerTitle, { color: colors.text }]}>
              Request <Text style={[styles.titleItalic, styles.headerTitleItalic]}>changes</Text>
            </Text>
          </View>
          <TouchableOpacity style={[styles.iconButton, { backgroundColor: isLight ? themePalette.hex_f1f5f9 : themePalette.hex_161928, borderColor: colors.border }]}>
            <Ionicons name="help-circle-outline" size={22} color={isLight ? colors.muted : themePalette.hex_8e93a6} />
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.messageScroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          <Text style={[styles.subtitle, { color: colors.muted }]}>Quote #{quote?.quoteId || 'Q-2026-0412'} · we'll revise within 2 hours</Text>

          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>WHAT WOULD YOU LIKE TO CHANGE?</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <View style={styles.chipsContainer}>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, { backgroundColor: themePalette.hex_000000, borderColor: isSelected ? themePalette.hex_d0a85c : colors.border }]}
                  onPress={() => setSelectedCategory(cat)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.chipText, { color: isSelected ? themePalette.hex_d0a85c : themePalette.hex_ffffff }]}>{cat}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>CONVERSATION</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <View style={styles.chatContainer}>
            {messages.length === 0 ? (
              <Text style={[styles.emptyChatText, { color: colors.muted }]}>No messages yet. Select a category and send your request.</Text>
            ) : (
              messages.map((m) =>
                m.type === 'agent' ? (
                  <View key={m.id} style={styles.messageRowLeft}>
                    <View style={[styles.avatar, { backgroundColor: themePalette.hex_3a72ec }]}>
                      <Text style={styles.avatarText}>AD</Text>
                    </View>
                    <View style={[styles.agentBubble, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_121626, borderColor: colors.border }]}>
                      <Text style={styles.agentName}>
                        {m.name} <Text style={styles.agentRole}>· German desk</Text>
                      </Text>
                      <Text style={[styles.messageText, { color: colors.text }]}>{m.text}</Text>
                      <Text style={[styles.timeText, { color: colors.muted }]}>{m.time}</Text>
                    </View>
                  </View>
                ) : (
                  <View key={m.id} style={styles.messageRowRight}>
                    <View style={[styles.userBubble, { backgroundColor: isLight ? themePalette.hex_f1f5f9 : themePalette.hex_151722, borderColor: colors.border }]}>
                      <Text style={[styles.messageText, { color: colors.text }]}>{m.text}</Text>
                      <Text style={[styles.timeText, { color: colors.muted }]}>{m.time}</Text>
                    </View>
                    <View style={[styles.avatar, { backgroundColor: themePalette.hex_b89b48 }]}>
                      <Text style={styles.avatarText}>{initials}</Text>
                    </View>
                  </View>
                )
              )
            )}
          </View>
        </ScrollView>

        <View style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: insets.bottom + s(12) }]}>
          <View style={styles.footerRow}>
            <View style={[styles.footerInputWrap, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_121626, borderColor: colors.border }]}>
              <TextInput
                style={[styles.footerInput, { color: colors.text }]}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Type text"
                placeholderTextColor={colors.muted}
                returnKeyType="send"
                onSubmitEditing={handleSend}
              />
            </View>
            <TouchableOpacity
              disabled={sending || !inputText.trim()}
              style={[styles.sendButtonSmall, { backgroundColor: themePalette.hex_000000, opacity: sending || !inputText.trim() ? 0.6 : 1 }]}
              activeOpacity={0.8}
              onPress={handleSend}
            >
              {sending ? <ActivityIndicator size="small" color={themePalette.hex_ffffff} /> : <Ionicons name="arrow-forward" size={18} color={themePalette.hex_ffffff} />}
            </TouchableOpacity>
          </View>
          <Text style={[styles.disclaimerText, { color: colors.muted }]}>Quote stays valid while under revision</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = makeThemeStyles(() => StyleSheet.create({
  container: { flex: 1, backgroundColor: themePalette.hex_0b0d1b },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: s(16), paddingVertical: s(12) },
  headerTitleWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { textAlign: 'center', marginTop: 0, fontSize: font.display },
  headerTitleItalic: { fontSize: font.display },
  iconButton: { width: 36, height: 36, borderRadius: 10, backgroundColor: themePalette.hex_161928, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: themePalette.hex_1c2035 },
  messageScroll: { flex: 1 },
  scrollContent: { paddingHorizontal: s(16), paddingBottom: s(20) },
  title: { fontSize: font.display, fontWeight: '400', color: themePalette.hex_ffffff, marginTop: s(8) },
  titleItalic: { fontStyle: 'italic', color: themePalette.hex_1e293b, fontWeight: 'normal' },
  subtitle: { fontSize: font.bodySmall, color: themePalette.hex_7b8cb2, marginTop: s(4), marginBottom: s(20) },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginVertical: s(14) },
  sectionTitle: { fontSize: font.small, fontWeight: '700', color: themePalette.hex_555c77, letterSpacing: 0.8 },
  dividerLine: { flex: 1, height: 1, backgroundColor: themePalette.hex_1c2035, marginLeft: s(10) },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: s(10) },
  chip: { paddingVertical: s(8), paddingHorizontal: s(14), borderRadius: 20, backgroundColor: themePalette.hex_141727, borderWidth: 1, borderColor: themePalette.hex_242a42 },
  chipText: { fontSize: font.bodySmall, color: themePalette.hex_8e93a6, fontWeight: '500' },
  chatContainer: { gap: 14 },
  messageRowLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  messageRowRight: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'flex-end', gap: 10 },
  avatar: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: s(2) },
  avatarText: { color: themePalette.hex_ffffff, fontSize: font.small, fontWeight: 'bold' },
  agentBubble: { maxWidth: '76%', flexShrink: 1, backgroundColor: themePalette.hex_121626, borderRadius: 14, borderTopLeftRadius: 4, padding: s(12), borderWidth: 1, borderColor: themePalette.hex_1d233a, alignSelf: 'flex-start' },
  userBubble: { maxWidth: '76%', flexShrink: 1, backgroundColor: themePalette.hex_151722, borderRadius: 14, borderTopRightRadius: 4, padding: s(12), borderWidth: 1, borderColor: themePalette.hex_2b2621, alignSelf: 'flex-start' },
  agentName: { fontSize: font.sm, fontWeight: 'bold', color: themePalette.hex_d0a85c, marginBottom: s(4) },
  agentRole: { fontWeight: 'normal', color: themePalette.hex_7b8cb2 },
  messageText: { fontSize: font.bodySmall, color: themePalette.hex_e0e6ed, lineHeight: 18 },
  timeText: { fontSize: font.xs, color: themePalette.hex_4b536b, marginTop: s(6) },
  footer: { paddingHorizontal: s(16), paddingTop: s(24), paddingBottom: s(16), backgroundColor: themePalette.hex_0b0d1b, borderTopWidth: 1, borderTopColor: 'transparent' },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%' },
  footerInputWrap: { flex: 1, backgroundColor: themePalette.hex_121626, borderRadius: 12, borderWidth: 1, borderColor: themePalette.hex_1d233a, paddingHorizontal: s(12), height: 44, justifyContent: 'center' },
  footerInput: { flex: 1, color: themePalette.hex_ffffff, fontSize: font.bodySmall, padding: s(0) },
  sendButtonSmall: { backgroundColor: themePalette.hex_ddb763, borderRadius: 999, justifyContent: 'center', alignItems: 'center', height: 44, width: 44 },
  emptyChatText: { fontSize: font.bodySmall, textAlign: 'center', marginVertical: s(20), lineHeight: 18 },
  disclaimerText: { color: themePalette.hex_4b536b, fontSize: font.small, marginTop: s(8), textAlign: 'center', width: '100%' },
}));

export default RequestChangesScreen;
