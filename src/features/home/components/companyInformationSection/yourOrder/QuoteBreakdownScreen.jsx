import React, { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Modal,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  HelpCircle,
  Building2,
  Landmark,
  ArrowRight,
  Clock,
  Check,
} from 'lucide-react-native';
import BackButton from '../../../../../components/buttons/BackButton';
import { font } from '../../../../../theme/typography';
import { useThemeColors, themePalette, makeThemeStyles } from '../../../../../theme/colors';
import RequestChangesScreen from './RequestChangesScreen';
import { s } from '../../../../../theme/responsive';
import { convertAmount, formatCurrency, acceptQuote, declineQuote, isQuoteReady } from './api/quoteApi';
import { useAppSelector } from '../../../../../store/hooks';
import Toast from 'react-native-toast-message';
import { ActivityIndicator } from 'react-native';

const QuoteBreakdownScreen = ({ onBackPress, onAccept, onDecline, quote }) => {
  const [localQuote, setLocalQuote] = useState(quote || null);
  React.useEffect(() => { setLocalQuote(quote || null); }, [quote]);
  const effectiveQuote = localQuote || quote || null;
  const qTotal = Number(effectiveQuote?.total ?? 3090);
  const qService = Number(effectiveQuote?.companyVista?.total ?? 1850);
  const qThird = Number(effectiveQuote?.thirdParty?.total ?? 1240);
  const qItemsService = effectiveQuote?.companyVista?.items || [];
  const qItemsThird = effectiveQuote?.thirdParty?.items || [];
  const quoteCurrency = String(effectiveQuote?.currency || 'EUR').toUpperCase();
  const insets = useSafeAreaInsets();
  const colors  = useThemeColors();
  const [selectedCurrency, setSelectedCurrency] = useState(quoteCurrency);
  const [showRequestChanges, setShowRequestChanges] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const acceptingRef = useRef(false);
  const [declining, setDeclining] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  React.useEffect(() => { setSelectedCurrency(quoteCurrency); }, [quoteCurrency]);

  const token = useAppSelector(s => s.auth.token);
  const pendingOrder = useAppSelector(s => s.auth.pendingOrderData);
  const user = useAppSelector(s => s.auth.user);
  const companyId = effectiveQuote?.companyId || pendingOrder?.companyId || user?.companies?.[0]?._id || user?.companies?.[0]?.id || null;
  const clientId = pendingOrder?.clientId || user?._id || user?.id || user?.userId || user?.clientId || null;

  const isDummyQuote = Boolean(effectiveQuote?.isDummy);
  const quoteStatus = String(effectiveQuote?.status || effectiveQuote?.raw?.status || '').toLowerCase();
  const isAcceptedQuote = quoteStatus === 'accepted';
  const isPaidQuote = quoteStatus === 'paid';
  const canAccept = isDummyQuote || !quoteStatus || quoteStatus === 'ready';
  const isReady = canAccept && !isPaidQuote && (isDummyQuote || isQuoteReady(effectiveQuote));
  const acceptDisabled = accepting || (!isReady && !isAcceptedQuote);

  const handleAccept = async () => {
    if (acceptingRef.current) return;
    if (isAcceptedQuote) {
      onAccept?.(effectiveQuote);
      return;
    }
    if (!isReady) {
      Toast.show({
        type: 'info',
        text1: isPaidQuote ? 'Payment already completed' : 'Quote not ready yet',
        text2: isPaidQuote ? 'Your filing is already paid' : 'Please wait until admin prepares the quote',
      });
      return;
    }
    if (isDummyQuote || !companyId) {
      onAccept?.(effectiveQuote);
      return;
    }
    acceptingRef.current = true;
    setAccepting(true);
    try {
      const res = await acceptQuote({ companyId, token, clientId });
      if (res.isSuccess) {
        const acceptedUpdate = { status: 'accepted' };
        if (res.quote?.validUntil) {
          setLocalQuote(prev => ({ ...(prev || effectiveQuote), ...res.quote, ...acceptedUpdate }));
        } else if (res.data?.quote?.validUntil) {
          const q = res.data.quote;
          setLocalQuote(prev => ({ ...(prev || effectiveQuote), validUntil: q.validUntil || q.validTill || q.expiryDate, daysRemaining: q.daysRemaining ?? q.daysLeft, ...acceptedUpdate }));
        } else {
          setLocalQuote(prev => ({ ...(prev || effectiveQuote), ...acceptedUpdate }));
        }
        Toast.show({ type: 'success', text1: res.message || 'Quote accepted, proceed to payment' });
        onAccept?.(effectiveQuote, res.data);
      } else if (/cannot be accepted while it is 'accepted'|already accepted/i.test(String(res.error || ''))) {
        setLocalQuote(prev => ({ ...(prev || effectiveQuote), status: 'accepted' }));
        onAccept?.(effectiveQuote, res.data);
      } else {
        Toast.show({ type: 'error', text1: res.error || 'Failed to accept quote' });
      }
    } catch (err) {
      Toast.show({ type: 'error', text1: err?.message || 'Network error' });
    } finally {
      acceptingRef.current = false;
      setAccepting(false);
    }
  };

  const handleDecline = async () => {
    if (effectiveQuote?.isDummy || !companyId) {
      Toast.show({ type: 'info', text1: 'Quote declined (demo)' });
      onDecline?.(effectiveQuote);
      setShowDeclineModal(false);
      return;
    }
    setDeclining(true);
    try {
      const res = await declineQuote({ companyId, token, clientId, reason: declineReason });
      if (res.isSuccess) {
        if (res.quote?.validUntil) {
          setLocalQuote(prev => ({ ...(prev || effectiveQuote), ...res.quote }));
        }
        Toast.show({ type: 'success', text1: res.message || 'Quote declined' });
        setShowDeclineModal(false);
        setDeclineReason('');
        onDecline?.(effectiveQuote, res.data);
      } else {
        Toast.show({ type: 'error', text1: res.error || 'Failed to decline quote' });
      }
    } catch (err) {
      Toast.show({ type: 'error', text1: err?.message || 'Network error' });
    } finally {
      setDeclining(false);
    }
  };
  // Admin jis currency me bhejega usi se convert hoga
  const fmt = (amount, curr) => {
    const target = String(curr || selectedCurrency).toUpperCase();
    const converted = convertAmount(amount, quoteCurrency, target);
    return formatCurrency(converted, target);
  };
  const price = (amount) => fmt(amount, selectedCurrency);

  const isLight = colors.mode === 'light';
  const bottomButtonBg = colors.bottomButtonBackground;
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showRequestChanges) {
        setShowRequestChanges(false);
        return true;
      }
      if (showDeclineModal) {
        setShowDeclineModal(false);
        return true;
      }
      onBackPress?.();
      return true;
    });
    return () => subscription.remove();
  }, [showRequestChanges, showDeclineModal, onBackPress]);
  if (showRequestChanges) {
    return <RequestChangesScreen quote={effectiveQuote} companyId={effectiveQuote?.companyId} onBackPress={() => setShowRequestChanges(false)} />;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      <StatusBar barStyle={isLight ? 'dark-content' : 'light-content'} backgroundColor={colors.background} />
      {/* Header Navigation */}
      <View style={[styles.header, { marginTop: s(8) }]}>
        <BackButton onPress={onBackPress} />
        <View style={styles.headerTitleWrap}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.mainTitle, styles.headerTitle, { color: colors.text }]}>
            Quote <Text style={styles.italicTitle}>breakdown</Text>
          </Text>
        </View>
        <TouchableOpacity style={[styles.iconButton]}>
          <HelpCircle color={themePalette.hex_9ca3af} size={20} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Title Section */}
        <View style={styles.titleContainer}>
          <Text style={[styles.subTitle, { color: colors.muted }]}>
            #{effectiveQuote?.quoteId || 'Q-2026-0412'} · {effectiveQuote?.companyId ? `Company ${String(effectiveQuote.companyId).slice(-6)}` : 'Meridian Global Ventures GmbH'} {effectiveQuote?.isDummy ? '(Dummy)' : ''}
          </Text>
        </View>

        {/* Currency Switcher */}
        <View style={[styles.currencyContainer, { backgroundColor: isLight ? themePalette.hex_f1f5f9 : themePalette.hex_0f172a, borderColor: colors.border }]}>
          {['EUR €', 'USD $', 'INR ₹'].map((curr) => {
            const currencyKey = curr.split(' ')[0];
            const isSelected = selectedCurrency === currencyKey;
            return (
              <TouchableOpacity
                key={curr}
                style={[
                  styles.currencyButton,
                  isSelected && [styles.currencyButtonActive, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_1e293b, shadowColor: isLight ? themePalette.hex_000 : 'transparent', shadowOpacity: isLight ? 0.06 : 0, elevation: isLight ? 1 : 0 }],
                ]}
                onPress={() => setSelectedCurrency(currencyKey)}>
                <Text
                  style={[
                    styles.currencyText,
                    { color: isSelected ? themePalette.hex_eab308 : colors.muted },
                  ]}>
                  {curr}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Section 1: CompanyVista Service */}
        <View style={[styles.sectionCard, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_0f172a, borderColor: colors.border }]}>
          <View style={[styles.sectionHeader, { backgroundColor: isLight ? themePalette.hex_f8fafc : themePalette.rgba_30_41_59_0_5, borderBottomColor: colors.border }]}>
            <View style={styles.sectionHeaderLeft}>
              <Building2 color={themePalette.hex_eab308} size={16} style={{ marginRight: s(8) }} />
              <Text style={[styles.sectionHeaderText, { color: colors.muted }]}>COMPANYVISTA SERVICE</Text>
            </View>
            <Text style={styles.sectionHeaderAmount}>{price(qService)}</Text>
          </View>

          {(qItemsService.length ? qItemsService : [
            { label: 'Formation management', desc: 'End-to-end coordination with notary and register', amount: 950 },
            { label: 'Registered address · 1 year', desc: 'Berlin business address with mail forwarding', amount: 480 },
            { label: 'Tax & VAT registration', desc: 'Finanzamt registration and VAT ID application', amount: 320 },
            { label: 'Bank account introduction', desc: 'Introduction to 2 partner banks', amount: 0, included: true },
            { label: 'Name availability check', desc: 'IHK pre-clearance', amount: 0, included: true },
          ]).map((it, idx, arr) => (
            <View key={`cv-${idx}`} style={[styles.itemRow, { borderBottomWidth: idx === arr.length - 1 ? 0 : 1, borderBottomColor: colors.border }]}>
              <View style={styles.itemMain}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{it.label}</Text>
                {!!it.desc && <Text style={[styles.itemDescription, { color: colors.muted }]}>{it.desc}</Text>}
              </View>
              {it.included || Number(it.amount) === 0 ? <Text style={styles.includedText}>Included</Text> : <Text style={[styles.itemPrice, { color: colors.text }]}>{price(it.amount)}</Text>}
            </View>
          ))}
        </View>

        {/* Section 2: Third-Party & Government */}
        <View style={[styles.sectionCard, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_0f172a, borderColor: colors.border }]}>
          <View style={[styles.sectionHeader, { backgroundColor: isLight ? themePalette.hex_f8fafc : themePalette.rgba_30_41_59_0_5, borderBottomColor: colors.border }]}>
            <View style={styles.sectionHeaderLeft}>
              <Landmark color={themePalette.hex_60a5fa} size={16} style={{ marginRight: s(8) }} />
              <Text style={[styles.sectionHeaderText, { color: colors.muted }]}>
                THIRD-PARTY & GOVERNMENT
              </Text>
            </View>
            <Text style={[styles.sectionHeaderAmount, { color: themePalette.hex_60a5fa }]}>
              {price(qThird)}
            </Text>
          </View>

          {(qItemsThird.length ? qItemsThird : [
            { label: 'Notary fees', desc: 'Statutory deed — set by German law', amount: 680 },
            { label: 'Commercial register (HRB)', desc: 'Handelregister entry fee', amount: 150 },
            { label: 'Certified translations', desc: '3 passports - sworn translator', amount: 270 },
            { label: 'Apostille & courier', desc: 'Document legalisation from India, UAE, Singapore', amount: 140 },
          ]).map((it, idx, arr) => (
            <View key={`tp-${idx}`} style={[styles.itemRow, { borderBottomWidth: idx === arr.length - 1 ? 0 : 1, borderBottomColor: colors.border }]}>
              <View style={styles.itemMain}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>{it.label}</Text>
                {!!it.desc && <Text style={[styles.itemDescription, { color: colors.muted }]}>{it.desc}</Text>}
              </View>
              {it.included || Number(it.amount) === 0 ? <Text style={styles.includedText}>Included</Text> : <Text style={[styles.itemPrice, { color: colors.text }]}>{price(it.amount)}</Text>}
            </View>
          ))}
        </View>

        {/* Total Summary Card */}
        <View style={[styles.sectionCard, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_0f172a, borderColor: isLight ? themePalette.hex_eab308 : themePalette.rgba_234_179_8_0_35 }]}>
          <View style={[styles.itemRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.itemTitle, { color: colors.muted, fontWeight: '500' }]}>Service</Text>
            <Text style={styles.itemPrice}>{price(qService)}</Text>
          </View>
          <View style={[styles.itemRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.itemTitle, { color: colors.muted, fontWeight: '500' }]}>Third-party</Text>
            <Text style={styles.itemPrice}>{price(qThird)}</Text>
          </View>
          <View style={[styles.itemRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.itemTitle, { color: colors.muted, fontWeight: '500' }]}>VAT</Text>
            <Text style={[styles.itemPrice, { color: themePalette.hex_10b981, fontSize: font.bodySmall }]}>{selectedCurrency === 'INR' ? '₹0 · reverse charge' : selectedCurrency === 'USD' ? '$0 · reverse charge' : '€0 · reverse charge'}</Text>
          </View>
          <View style={[styles.itemRow, { borderBottomWidth: 0, paddingTop: s(8) }]}>
            <Text style={[styles.itemTitle, { color: colors.text, fontSize: font.bodySmall, letterSpacing: 0.5 }]}>TOTAL</Text>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.itemPrice, { color: themePalette.hex_eab308, fontSize: font.display }]}>{price(qTotal)}</Text>
              <Text style={[styles.convertedInline, { color: colors.muted }]}>{selectedCurrency === 'INR' ? `≈ ${fmt(qTotal, 'EUR')} · ${fmt(qTotal, 'USD')}` : selectedCurrency === 'USD' ? `≈ ${fmt(qTotal, 'EUR')} · ${fmt(qTotal, 'INR')}` : `≈ ${fmt(qTotal, 'USD')} · ${fmt(qTotal, 'INR')}`}</Text>
            </View>
          </View>
        </View>

        {/* Info Banners */}
        <View style={styles.infoBanner}>
          <Check color={themePalette.hex_10b981} size={14} style={{ marginRight: s(8), marginTop: s(2) }} />
          <Text style={styles.infoBannerText}>
            <Text style={{ fontWeight: '700', color: themePalette.hex_10b981 }}>No hidden costs.</Text>
            <Text style={{ color: colors.muted }}> Third-party fees are charged at cost with receipts. Any surplus is refunded.</Text>
          </Text>
        </View>

        <View style={[styles.infoBanner, { backgroundColor: themePalette.rgba_234_179_8_0_08, borderColor: themePalette.rgba_234_179_8_0_2 }]}>
          <Clock color={themePalette.hex_eab308} size={14} style={{ marginRight: s(8) }} />
          <Text style={styles.infoBannerText}>
            <Text style={{ color: colors.muted }}>Valid until </Text>
            <Text style={{ fontWeight: '700', color: themePalette.hex_eab308 }}>{effectiveQuote?.validUntil || '20 June 2028'}</Text>
            <Text style={{ color: colors.muted }}> · {effectiveQuote?.daysRemaining ?? 13} days left</Text>
          </Text>
        </View>
      </ScrollView>

      {/* Bottom Action Footer */}
      <View style={[styles.footerContainer, { paddingBottom: insets.bottom + s(12), backgroundColor: colors.background, borderTopColor: colors.border }]}>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={[styles.declineButton, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_0f172a, borderColor: colors.border }]} onPress={() => setShowRequestChanges(true)}>
            <Text style={[styles.declineButtonText, { color: colors.text }]}>Request Changes</Text>
          </TouchableOpacity>

          <TouchableOpacity
            disabled={acceptDisabled}
            style={[styles.acceptButton, { backgroundColor: bottomButtonBg, opacity: acceptDisabled ? 0.6 : 1 }]}
            onPress={handleAccept}
          >
            {accepting ? (
              <ActivityIndicator size="small" color={colors.buttonText} style={{ marginRight: s(6) }} />
            ) : null}
            <Text style={[styles.acceptButtonText, { color: acceptDisabled ? colors.muted : colors.buttonText }]}>
              {accepting ? 'Accepting...' : isPaidQuote ? 'Payment completed' : isAcceptedQuote ? 'Proceed to Payment' : `Accept & Pay ${price(qTotal)}`}
            </Text>
            {!accepting && !isPaidQuote && <ArrowRight color={acceptDisabled ? colors.muted : colors.buttonText} size={18} style={{ marginLeft: s(6) }} />}
          </TouchableOpacity>
        </View>
        <Text style={[styles.footerSubText, { color: colors.muted }]}>
          Accepting locks this price for 30 days
        </Text>
        {/* Decline quote - API: POST /quote/:companyId/decline - only when quote ready */}
        <TouchableOpacity
          disabled={declining}
          style={{ marginTop: s(8), alignSelf: 'center', opacity: declining ? 0.6 : 1 }}
          onPress={() => setShowDeclineModal(true)}
        >
          <Text style={{ color: colors.danger, fontSize: font.bodySmall, fontWeight: '600' }}>
            {declining ? 'Declining...' : 'Decline quote'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Decline Reason Modal */}
      <Modal visible={showDeclineModal} transparent animationType="fade" onRequestClose={() => setShowDeclineModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_0f172a, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Decline quote?</Text>
            <Text style={[styles.modalSubtitle, { color: colors.muted }]}>
              Valid until {effectiveQuote?.validUntil || '20 June 2028'} · {effectiveQuote?.daysRemaining ?? 13} days left
            </Text>
            <TextInput
              style={[styles.reasonInput, { backgroundColor: isLight ? themePalette.hex_f8fafc : themePalette.hex_070c16, borderColor: colors.border, color: colors.text }]}
              placeholder="Reason (optional)"
              placeholderTextColor={colors.muted}
              value={declineReason}
              onChangeText={setDeclineReason}
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalRow}>
              <TouchableOpacity
                style={[styles.modalCancel, { borderColor: colors.border, backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_070c16 }]}
                onPress={() => { setShowDeclineModal(false); setDeclineReason(''); }}
                disabled={declining}
              >
                <Text style={[styles.modalCancelText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalDecline, { opacity: declining ? 0.6 : 1 }]}
                onPress={handleDecline}
                disabled={declining}
              >
                {declining ? <ActivityIndicator size="small" color={themePalette.hex_ffffff} /> : <Text style={styles.modalDeclineText}>Decline</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default QuoteBreakdownScreen;

const styles = makeThemeStyles(() => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: themePalette.hex_070c16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: s(12),
    paddingBottom: s(8),
  },
  headerTitleWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    textAlign: 'center',
    marginBottom: 0,
    fontSize: font.display,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: themePalette.hex_111827,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: themePalette.hex_1f2937,
  },
  scrollContainer: {
    paddingHorizontal: s(12),
    paddingBottom: s(110),
  },
  titleContainer: {
    marginVertical: s(16),
  },
  mainTitle: {
    fontSize: font.display,
    color: themePalette.hex_ffffff,
    fontWeight: '400',
  },
  italicTitle: {
    fontStyle: 'italic',
    color: themePalette.hex_eab308,
    fontWeight: 'normal',
  },
  subTitle: {
    color: themePalette.hex_9ca3af,
    fontSize: font.bodySmall,
    marginTop: s(4),
  },
  currencyContainer: {
    flexDirection: 'row',
    backgroundColor: themePalette.hex_0f172a,
    borderRadius: 10,
    padding: s(4),
    borderWidth: 1,
    borderColor: themePalette.hex_1e293b,
    marginBottom: s(20),
  },
  currencyButton: {
    flex: 1,
    paddingVertical: s(8),
    alignItems: 'center',
    borderRadius: 8,
  },
  currencyButtonActive: {
    backgroundColor: themePalette.hex_1e293b,
  },
  currencyText: {
    color: themePalette.hex_9ca3af,
    fontWeight: '600',
    fontSize: font.bodySmall,
  },
  currencyTextActive: {
    color: themePalette.hex_eab308,
  },
  sectionCard: {
    backgroundColor: themePalette.hex_0f172a,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: themePalette.hex_1e293b,
    marginBottom: s(16),
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: s(14),
    paddingVertical: s(12),
    backgroundColor: themePalette.rgba_30_41_59_0_5,
    borderBottomWidth: 1,
    borderBottomColor: themePalette.hex_1e293b,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeaderText: {
    color: themePalette.hex_9ca3af,
    fontSize: font.small,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  sectionHeaderAmount: {
    color: themePalette.hex_eab308,
    fontWeight: 'bold',
    fontSize: font.base,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: s(14),
    paddingVertical: s(12),
    borderBottomWidth: 1,
    borderBottomColor: themePalette.hex_1e293b,
  },
  itemMain: {
    flex: 1,
    marginRight: s(12),
  },
  itemTitle: {
    color: themePalette.hex_ffffff,
    fontSize: font.base,
    fontWeight: '600',
  },
  itemDescription: {
    color: themePalette.hex_6b7280,
    fontSize: font.sm,
    marginTop: s(2),
  },
  itemPrice: {
    color: themePalette.hex_ffffff,
    fontWeight: 'bold',
    fontSize: font.base,
  },
  includedText: {
    color: themePalette.hex_10b981,
    fontWeight: '600',
    fontSize: font.bodySmall,
  },
  footerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: themePalette.hex_070c16,
    paddingHorizontal: s(16),
    paddingTop: s(6),
    borderTopWidth: 1,
    borderTopColor: themePalette.hex_1e293b,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  declineButton: {
    width: '38%',
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: themePalette.hex_1e293b,
    backgroundColor: themePalette.hex_0f172a,
    justifyContent: 'center',
    alignItems: 'center',
  },
  declineButtonText: {
    color: themePalette.hex_ffffff,
    fontWeight: 'bold',
    fontSize: font.base,
  },
  acceptButton: {
    width: '60%',
    height: 48,
    borderRadius: 12,
    backgroundColor: themePalette.hex_eab308,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptButtonText: {
    fontWeight: '700',
    fontSize: font.base,
  },
  footerSubText: {
    color: themePalette.hex_6b7280,
    fontSize: font.small,
    textAlign: 'center',
    marginTop: s(8),
  },
  convertedInline: {
    color: themePalette.hex_6b7280,
    fontSize: font.small,
    marginTop: s(2),
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: themePalette.rgba_16_185_129_0_08,
    borderWidth: 1,
    borderColor: themePalette.rgba_16_185_129_0_2,
    borderRadius: 10,
    paddingHorizontal: s(12),
    paddingVertical: s(10),
    marginBottom: s(12),
  },
  infoBannerText: {
    flex: 1,
    fontSize: font.sm,
    lineHeight: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: themePalette.rgba_0_0_0_0_5,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: s(16),
  },
  modalCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: s(16),
  },
  modalTitle: {
    fontSize: font.xxl,
    fontWeight: '700',
    marginBottom: s(4),
  },
  modalSubtitle: {
    fontSize: font.sm,
    marginBottom: s(12),
  },
  reasonInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: s(12),
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: font.bodySmall,
    marginBottom: s(16),
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancel: {
    paddingHorizontal: s(16),
    paddingVertical: s(10),
    borderRadius: 10,
    borderWidth: 1,
  },
  modalCancelText: {
    fontWeight: '600',
    fontSize: font.bodySmall,
  },
  modalDecline: {
    backgroundColor: themePalette.hex_ef4444,
    paddingHorizontal: s(16),
    paddingVertical: s(10),
    borderRadius: 10,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDeclineText: {
    color: themePalette.hex_ffffff,
    fontWeight: '700',
    fontSize: font.bodySmall,
  },
}));
