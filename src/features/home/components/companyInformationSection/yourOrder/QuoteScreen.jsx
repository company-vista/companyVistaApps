import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  HelpCircle,
  FileText,
  Clock,
  Check,
  ArrowRight,
} from 'lucide-react-native';
import BackButton from '../../../../../components/buttons/BackButton';
import { font } from '../../../../../theme/typography';
import { useThemeColors, themePalette, makeThemeStyles } from '../../../../../theme/colors';
import { s } from '../../../../../theme/responsive';
import { useAppSelector } from '../../../../../store/hooks';
import { fetchQuote, isQuoteReady, formatCurrency, formatConverted } from './api/quoteApi';

const QuoteScreen = ({ onBackPress, onViewBreakdown, amount = 0, selectedCompany = null, quote: quoteProp = null }) => {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const isLight = colors.mode === 'light';
  const bottomButtonBg = colors.bottomButtonBackground;
  const token = useAppSelector((state) => state.auth.token);
  const pendingOrder = useAppSelector((state) => state.auth.pendingOrderData);
  const authUser = useAppSelector((state) => state.auth.user);
  const signupFullName = pendingOrder?.fullName || authUser?.name || [authUser?.firstName, authUser?.lastName].filter(Boolean).join(' ') || selectedCompany?.name || 'User';
  const signupInitials = signupFullName.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'U';
  const signupFirstName = signupFullName.trim().split(/\s+/)[0] || 'User';

  const [quote, setQuote] = useState(quoteProp || null);
  const [loadingQuote, setLoadingQuote] = useState(!quoteProp);
  useEffect(() => {
    if (quoteProp) { setQuote(quoteProp); setLoadingQuote(false); return; }
    let mounted = true;
    setLoadingQuote(true);
    const cid = selectedCompany?.id || selectedCompany?._id || pendingOrder?.companyId;
    fetchQuote({ companyId: cid, token, invoiceId: pendingOrder?.orderId })
      .then(res => { if (mounted) setQuote(res.quote); })
      .finally(() => { if (mounted) setLoadingQuote(false); });
    return () => { mounted = false; };
  }, [selectedCompany?.id, selectedCompany?._id, pendingOrder?.companyId, pendingOrder?.orderId, token, quoteProp]);

  const effectiveQuote = quote;
  const rawAmount = (amount && Number(amount) > 0 ? amount : [effectiveQuote?.total, effectiveQuote?.totalAmount, effectiveQuote?.raw?.total, effectiveQuote?.raw?.totalAmount].find(v => Number(v) > 0) ?? 0);
  const numericAmount = Number(rawAmount) || 0;
  const hasAmount = isQuoteReady(effectiveQuote) && numericAmount > 0;
  const companyVistaTotal = Number(effectiveQuote?.companyVista?.total ?? 0);
  const thirdPartyTotal = Number(effectiveQuote?.thirdParty?.total ?? 0);
  const quoteCurrency = String(effectiveQuote?.currency || 'EUR').toUpperCase();
  // displayTotal ab admin ki currency me, convert bhi dikhayega
  const displayTotal = hasAmount ? formatCurrency(numericAmount, quoteCurrency) : formatCurrency(0, quoteCurrency);
  const otherCurr = quoteCurrency === 'EUR' ? 'USD' : quoteCurrency === 'USD' ? 'EUR' : 'EUR';
  const displayConverted = hasAmount ? `≈ ${formatConverted(numericAmount, quoteCurrency, otherCurr)} ${otherCurr}` : `≈ ${formatCurrency(0, otherCurr)} ${otherCurr}`;

  // Format validUntil: "2028-06-20T00:00:00.000Z" / "20 June 2028" / "2028-06-20" -> "20 June 2028"
  const formatValidUntil = (val) => {
    if (!val) return '—';
    const str = String(val).trim();
    // already formatted like "20 June 2028" (contains month name) -> return as is
    if (/[A-Za-z]{3,}\s+\d{1,2}|\d{1,2}\s+[A-Za-z]{3,}/.test(str) && str.length < 30) {
      // normalize to Title case
      return str;
    }
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    return str;
  };
  const formattedValidUntil = formatValidUntil(effectiveQuote?.validUntil);
  // Days left: API ka daysRemaining use karo, nahi to validUntil se calculate karo
  const getDaysRemaining = (validUntil, apiDays) => {
    if (apiDays != null && !isNaN(Number(apiDays))) return Number(apiDays);
    if (!validUntil) return null;
    const target = new Date(String(validUntil).trim());
    // Try parsing formatted "20 June 2028" as well
    let t = target;
    if (isNaN(t.getTime())) {
      // try Date parse with en-GB format already handled
      return null;
    }
    const now = new Date();
    // strip time for day diff
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const diffMs = end - start;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return diffDays >= 0 ? diffDays : 0;
  };
  const daysRemaining = getDaysRemaining(effectiveQuote?.validUntil, effectiveQuote?.daysRemaining);
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBackPress?.();
      return true;
    });
    return () => subscription.remove();
  }, [onBackPress]);
  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: colors.background }]}>
      <StatusBar barStyle={isLight ? 'dark-content' : 'light-content'} backgroundColor={colors.background} />
      {/* Header Navigation */}
      <View style={[styles.header, { marginTop: s(8) }]}>
        <BackButton onPress={onBackPress} />
        <View style={styles.headerTitleWrap}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.mainTitle, styles.headerTitle, { color: colors.text }]}>
            Your quote is <Text style={styles.italicTitle}>ready</Text>
          </Text>
        </View>
        <TouchableOpacity style={styles.iconButton}>
          <HelpCircle color={themePalette.hex_9ca3af} size={20} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Quote Info Card */}
        <View style={[styles.quoteCard, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_121a2c, borderColor: colors.border }]}>
          <View style={styles.fileIconContainer}>
            <FileText color={themePalette.hex_eab308} size={24} />
          </View>
          <View style={styles.quoteDetails}>
            <Text style={[styles.quoteHeader, { color: colors.text }]}>Quote #{effectiveQuote?.quoteId || '—'}</Text>
            <Text style={[styles.quoteSubText, { color: colors.muted }]}>
              Prepared by {effectiveQuote?.preparedBy || '—'} · {effectiveQuote?.preparedByRole || ''} · {effectiveQuote?.preparedAt || ''}
            </Text>
          </View>
          {loadingQuote && <ActivityIndicator size="small" color={colors.muted} style={{ marginLeft: s(8) }} />}
        </View>

        {/* Breakdown Card - amounts admin API se - currency auto */}
        <View style={[styles.breakdownCard, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_121a2c, borderColor: colors.border }]}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.muted }]}>CompanyVista service</Text>
            <Text style={[styles.value, { color: colors.text }]}>{hasAmount ? formatCurrency(companyVistaTotal, quoteCurrency) : formatCurrency(0, quoteCurrency)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.muted }]}>Third-party & government</Text>
            <Text style={[styles.value, { color: colors.text }]}>{hasAmount ? formatCurrency(thirdPartyTotal, quoteCurrency) : formatCurrency(0, quoteCurrency)}</Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: colors.muted }]}>TOTAL</Text>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.totalAmount}>{displayTotal}</Text>
              <Text style={[styles.convertedAmount, { color: colors.muted }]}>{displayConverted}</Text>
            </View>
          </View>
          {!hasAmount && (
            <Text style={[styles.convertedAmount, { color: colors.muted, textAlign: 'center', marginTop: 8 }]}>
              Awaiting admin to add quote amount
            </Text>
          )}
        </View>

        {/* Validity Banner - formatted validUntil + days left */}
        <View style={[styles.validityCard, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_121a2c, borderColor: colors.border }]}>
          <Clock color={themePalette.hex_eab308} size={18} style={{ marginRight: s(8) }} />
          <Text style={[styles.validityText, { color: colors.muted }]}>
            Valid until <Text style={styles.boldText}>{formattedValidUntil}</Text> · {daysRemaining != null ? `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} remaining` : '— days remaining'}
          </Text>
        </View>

        {/* Included Items Section */}
        <View style={styles.sectionHeaderContainer}>
          <View style={[styles.line, { backgroundColor: colors.border }]} />
          <Text style={[styles.sectionHeader, { color: colors.muted }]}>WHAT'S INCLUDED</Text>
          <View style={[styles.line, { backgroundColor: colors.border }]} />
        </View>

        <View style={styles.grid}>
          <View style={styles.gridColumn}>
            <View style={styles.checkItem}>
              <Check color={themePalette.hex_22c55e} size={16} />
              <Text style={[styles.checkText, { color: colors.text }]}>Name reservation</Text>
            </View>
            <View style={styles.checkItem}>
              <Check color={themePalette.hex_22c55e} size={16} />
              <Text style={[styles.checkText, { color: colors.text }]}>Registered address</Text>
            </View>
            <View style={styles.checkItem}>
              <Check color={themePalette.hex_22c55e} size={16} />
              <Text style={[styles.checkText, { color: colors.text }]}>Tax registration</Text>
            </View>
          </View>

          <View style={styles.gridColumn}>
            <View style={styles.checkItem}>
              <Check color={themePalette.hex_22c55e} size={16} />
              <Text style={[styles.checkText, { color: colors.text }]}>Notary coordination</Text>
            </View>
            <View style={styles.checkItem}>
              <Check color={themePalette.hex_22c55e} size={16} />
              <Text style={[styles.checkText, { color: colors.text }]}>Commercial register</Text>
            </View>
            <View style={styles.checkItem}>
              <Check color={themePalette.hex_22c55e} size={16} />
              <Text style={[styles.checkText, { color: colors.text }]}>Bank introduction</Text>
            </View>
          </View>
        </View>

        {/* Note Box - signup user */}
        <View style={[styles.noteCard, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_121a2c, borderColor: colors.border }]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{signupInitials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.noteTitle}>Note for {signupFirstName}</Text>
            <Text style={[styles.noteDescription, { color: colors.muted }]}>
              {effectiveQuote?.noteForCustomer ? effectiveQuote.noteForCustomer.replace('{firstName}', signupFirstName) : `Hi ${signupFirstName}, awaiting admin quote details.`}
            </Text>
          </View>
        </View>

        {/* CTA Button - disabled till admin adds amount */}
        <TouchableOpacity
          disabled={!hasAmount || loadingQuote}
          style={[styles.button, { backgroundColor: hasAmount && !loadingQuote ? bottomButtonBg : colors.border, opacity: hasAmount && !loadingQuote ? 1 : 0.6 }]}
          activeOpacity={0.8}
          onPress={hasAmount && !loadingQuote ? () => onViewBreakdown?.(effectiveQuote) : undefined}
        >
          {loadingQuote ? <ActivityIndicator size="small" color={colors.muted} /> : null}
          <Text style={[styles.buttonText, { color: hasAmount && !loadingQuote ? colors.buttonText : colors.muted }]}>{loadingQuote ? 'Loading quote...' : hasAmount ? 'View Full Breakdown' : 'Awaiting Quote Amount'}</Text>
          {!loadingQuote && <ArrowRight color={hasAmount && !loadingQuote ? colors.buttonText : colors.muted} size={18} style={{ marginLeft: s(8) }} />}
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
};

export default QuoteScreen;

const styles = makeThemeStyles(() => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: themePalette.hex_0b101d,
  },
  scrollContainer: {
    paddingHorizontal: s(12),
    paddingBottom: s(10),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: s(24),
    paddingHorizontal: s(20),
    paddingTop: s(10),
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
    backgroundColor: themePalette.hex_161f33,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: themePalette.hex_26334d,
  },
  titleContainer: {
    marginBottom: s(20),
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
    fontSize: font.base,
    marginTop: s(4),
  },
  quoteCard: {
    flexDirection: 'row',
    backgroundColor: themePalette.hex_121a2c,
    borderRadius: 12,
    padding: s(16),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: themePalette.hex_26334d,
    marginBottom: s(16),
  },
  fileIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: themePalette.rgba_234_179_8_0_1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: themePalette.rgba_234_179_8_0_3,
    marginRight: s(12),
  },
  quoteDetails: {
    flex: 1,
  },
  quoteHeader: {
    color: themePalette.hex_ffffff,
    fontWeight: 'bold',
    fontSize: font.lg,
  },
  quoteSubText: {
    color: themePalette.hex_9ca3af,
    fontSize: font.sm,
    marginTop: s(2),
  },
  breakdownCard: {
    backgroundColor: themePalette.hex_121a2c,
    borderRadius: 12,
    padding: s(16),
    borderWidth: 1,
    borderColor: themePalette.hex_26334d,
    marginBottom: s(16),
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: s(12),
  },
  label: {
    color: themePalette.hex_9ca3af,
    fontSize: font.base,
  },
  value: {
    color: themePalette.hex_ffffff,
    fontWeight: '600',
    fontSize: font.md,
  },
  divider: {
    height: 1,
    backgroundColor: themePalette.hex_26334d,
    marginVertical: s(12),
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  totalLabel: {
    color: themePalette.hex_9ca3af,
    fontWeight: 'bold',
    fontSize: font.sm,
    marginTop: s(6),
  },
  totalAmount: {
    color: themePalette.hex_eab308,
    fontSize: font.displayXL,
    fontWeight: '500',
  },
  convertedAmount: {
    color: themePalette.hex_6b7280,
    fontSize: font.sm,
    marginTop: s(2),
  },
  validityCard: {
    flexDirection: 'row',
    backgroundColor: themePalette.hex_121a2c,
    borderRadius: 20,
    paddingVertical: s(12),
    paddingHorizontal: s(16),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: themePalette.hex_26334d,
    marginBottom: s(24),
  },
  validityText: {
    color: themePalette.hex_9ca3af,
    fontSize: font.bodySmall,
  },
  boldText: {
    color: themePalette.hex_eab308,
    fontWeight: 'bold',
  },
  sectionHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: s(16),
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: themePalette.hex_26334d,
  },
  sectionHeader: {
    color: themePalette.hex_6b7280,
    fontSize: font.sm,
    fontWeight: 'bold',
    marginHorizontal: s(10),
    letterSpacing: 1,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: s(24),
  },
  gridColumn: {
    flex: 1,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: s(12),
  },
  checkText: {
    color: themePalette.hex_d1d5db,
    fontSize: font.bodySmall,
    marginLeft: s(8),
  },
  noteCard: {
    flexDirection: 'row',
    backgroundColor: themePalette.hex_121a2c,
    borderRadius: 12,
    padding: s(16),
    borderWidth: 1,
    borderColor: themePalette.hex_26334d,
    marginBottom: s(24),
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: themePalette.hex_3b82f6,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: s(12),
  },
  avatarText: {
    color: themePalette.hex_ffffff,
    fontWeight: 'bold',
    fontSize: font.sm,
  },
  noteTitle: {
    color: themePalette.hex_60a5fa,
    fontWeight: 'bold',
    fontSize: font.base,
    marginBottom: s(4),
  },
  noteDescription: {
    color: themePalette.hex_9ca3af,
    fontSize: font.sm,
    lineHeight: 18,
  },
  button: {
    width: '100%',
    backgroundColor: themePalette.hex_eab308,
    borderRadius: 24,
    minHeight: s(50),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: s(20),
  },
  buttonText: {
    fontSize: font.md,
    fontWeight: '700',
  },
}));
