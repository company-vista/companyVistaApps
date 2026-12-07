import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Clock, Check, RefreshCw } from 'lucide-react-native';
import BackButton from '../../../../../components/buttons/BackButton';
import { font } from '../../../../../theme/typography';
import { useThemeColors, themePalette, makeThemeStyles } from '../../../../../theme/colors';
import { s } from '../../../../../theme/responsive';
import { useAppSelector } from '../../../../../store/hooks';
import { fetchQuote, formatCurrency } from './api/quoteApi';
import { fetchReviewApi } from '../../../../../features/auth/api/orderApi';

const OrderDetailsScreen = ({
  onBackPress,
  onMessagePress,
  onNextPress,
  submission = {},
  progress = 0,
  selectedCompany = null,
}) => {
  const colors = useThemeColors();
  const isLight = colors.mode === 'light';
  const bottomButtonBg = colors.bottomButtonBackground;
  const insets = useSafeAreaInsets();
  const registration = useAppSelector((state) => state.companyRegistration);
  const fallbackCompany = useAppSelector((state) => state.auth.user?.companies?.[0]);
  const pendingOrder = useAppSelector((state) => state.auth.pendingOrderData);
  // Build display values: priority -> submission prop -> pendingOrder (ReviewAndConfirm data) -> selectedCompany -> registration
  // dedup LLC: "Acme LLC LLC" / "Acme L.L.C." + LLC -> single suffix
  const isUSOrder = pendingOrder?.selectedCountry === 'US' || pendingOrder?.selectedJurisdiction === 'US';
  const buildPendingCompanyName = () => {
    if (!pendingOrder?.companyName) return null;
    const base = String(pendingOrder.companyName).trim();
    // LLC/structure suffix sirf USA ke liye — quoted/non-US me LLC galat dikhta hai
    const suffix = isUSOrder ? String(pendingOrder.selectedEnding || pendingOrder.selectedStructure || '').trim() : '';
    if (!suffix) return base;
    const normalize = (s) => s.toLowerCase().replace(/[\.\s-]/g, '');
    const normSuffix = normalize(suffix);
    // repeatedly strip trailing word that equals suffix (handles duplicate "LLC LLC" and L.L.C. vs LLC alias)
    let cleaned = base;
    let parts = cleaned.split(/\s+/);
    while (parts.length > 0 && normalize(parts[parts.length - 1]) === normSuffix) {
      parts.pop();
      cleaned = parts.join(' ');
    }
    return `${cleaned} ${suffix}`.trim();
  };
  const pendingCompanyName = buildPendingCompanyName();
  const pendingJurisdiction = isUSOrder
    ? `US ${pendingOrder?.selectedState || ''}, USA`
    : String(pendingOrder?.selectedCountry || pendingOrder?.selectedJurisdiction || pendingOrder?.selectedState || '').trim() || null;
  const companyVal =
    submission.company ??
    pendingCompanyName ??
    selectedCompany?.name ??
    registration.companyName ??
    fallbackCompany?.companyName ??
    '—';
  const jurisdictionVal =
    submission.jurisdiction ??
    pendingJurisdiction ??
    selectedCompany?.state ??
    selectedCompany?.countryOfIncorporation ??
    registration.stateOfIncorporation ??
    registration.jurisdictionName ??
    '—';
  const structureVal =
    !isUSOrder
      ? '—'
      : (submission.structure ??
        pendingOrder?.selectedStructure ??
        selectedCompany?.companyType ??
        registration.entityType ??
        '—');
  const shareholdersVal =
    submission.shareholders ??
    pendingOrder?.shareholdersCount ??
    (Array.isArray(registration.directors) && registration.directors.length > 0
      ? `${registration.directors.length} Shareholder(s)`
      : selectedCompany?.name
        ? '1 Shareholder'
        : '—');
  const orderRefVal =
    submission.orderRef ??
    pendingOrder?.orderId ??
    (selectedCompany?.id ? `#${String(selectedCompany.id).slice(-8).toUpperCase()}` : fallbackCompany?._id ? `#${String(fallbackCompany._id).slice(-8).toUpperCase()}` : '—');

  const token = useAppSelector((state) => state.auth.token);
  const [quote, setQuote] = useState(null);
  const [review, setReview] = useState(null);
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const refreshQuote = async () => {
    const cid = selectedCompany?.id || selectedCompany?._id || pendingOrder?.companyId;
    setRefreshing(true);
    setLoadingQuote(true);
    try {
      const res = await fetchQuote({ companyId: cid, token, invoiceId: pendingOrder?.orderId });
      setQuote(res.quote);
      // also refresh review pricing via GET /review/:companyId
      const r = await fetchReviewApi({ companyId: cid, token });
      if (r.isSuccess) setReview(r.data);
    } finally {
      setRefreshing(false);
      setLoadingQuote(false);
    }
  };
  useEffect(() => {
    let mounted = true;
    const cid = selectedCompany?.id || selectedCompany?._id || pendingOrder?.companyId;
    fetchQuote({ companyId: cid, token, invoiceId: pendingOrder?.orderId })
      .then(res => { if (mounted) setQuote(res.quote); })
      .finally(() => { if (mounted) setLoadingQuote(false); });
    // fetch review pricing — company & review page ke liye naya API
    fetchReviewApi({ companyId: cid, token }).then(r => { if (mounted && r.isSuccess) setReview(r.data); });
    return () => { mounted = false; };
  }, [selectedCompany?.id, selectedCompany?._id, pendingOrder?.companyId, pendingOrder?.orderId, token]);

  const effectiveQuote = quote;
  // review pricing via GET /review/:companyId — company.totalAmount || computeOrderTotal(data) yahi se aata hai
  const reviewAmount = review?.pricing?.totalAmount ?? review?.company?.totalAmount ?? 0;
  // Xyz LLC: admin ne totalAmount bheja ho to wo bhi pick karo, 0 ko skip karke first positive amount lo — review amount ko priority do
  const rawAmount = [
    reviewAmount,
    submission.amount, submission.adminAmount, submission.totalAmount,
    pendingOrder?.amount, pendingOrder?.runningTotal, pendingOrder?.totalAmount,
    selectedCompany?.quoteAmount, selectedCompany?.adminAmount, selectedCompany?.totalAmount,
    effectiveQuote?.total, effectiveQuote?.totalAmount, effectiveQuote?.raw?.total, effectiveQuote?.raw?.totalAmount,
  ].find(v => Number(v) > 0) ?? reviewAmount ?? 0;
  const numericAmount = Number(rawAmount) || 0;
  const effectiveCurrency =
    effectiveQuote?.currency ||
    review?.pricing?.currency ||
    review?.company?.currency ||
    pendingOrder?.currency ||
    'USD';
  const hasAmount = !loadingQuote && numericAmount > 0;
  // progress: 1 = only Details submitted, 2 = Quote being prepared done -> Review & approve active
  const derivedProgress = (() => {
    if (progress) return progress;
    if (hasAmount) return 2; // quote fill hone par Quote being prepared -> done, Review & approve -> active
    return 1; // quote pending -> Quote being prepared active (not done)
  })();
  const isStep1Done = true;
  const isStep2Active = derivedProgress === 1;
  const isStep2Done = derivedProgress >= 2;
  const isStep3Active = derivedProgress === 2;
  const isStep3Done = derivedProgress >= 3;
  const isStep4Active = derivedProgress === 3;
  const isStep4Done = derivedProgress >= 4;
  const hasSubmission = true;
  const isNextEnabled = hasAmount && !loadingQuote;
  // price define nahi hai toh back band - quote + payment pura karke hi homepage
  const isNoPriceOrder = Number(pendingOrder?.selectedCountryPrice ?? 0) === 0 && Number(pendingOrder?.selectedStatePrice ?? 0) === 0 && Number(pendingOrder?.bestStatePrice ?? 0) === 0 && pendingOrder?.orderId;
  const handleBack = onBackPress;
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack?.();
      return true;
    });
    return () => subscription.remove();
  }, [handleBack]);
  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: colors.background }]}>
      <StatusBar barStyle={isLight ? 'dark-content' : 'light-content'} backgroundColor={colors.background} />
      {/* Header */}
      <View style={[styles.header, { marginTop: s(8) }]}>
        <BackButton onPress={handleBack} />
        <View style={styles.headerTitleWrap}>
          <Text numberOfLines={1} style={[styles.mainTitle, styles.headerTitle, { color: colors.text }]}>
            Your{' '}
            <Text style={[styles.headerTitle, styles.italicTitle]}>order</Text>
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={[styles.subTitle, { color: colors.muted }]}>Track your company registration ? status updates appear here.</Text>
        </View>

        {/* Preparing Quote Banner - changes when admin quote ready */}
        <View style={[styles.statusBanner, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_0f1a30, borderColor: hasAmount ? themePalette.rgba_16_185_129_0_3 : colors.border }]}>
          <View style={[styles.bannerIconContainer, hasAmount && { backgroundColor: themePalette.rgba_16_185_129_0_15 }]}>
            {hasAmount ? <Check color={themePalette.hex_10b981} size={22} /> : loadingQuote ? <ActivityIndicator size="small" color={themePalette.hex_3b82f6} /> : <Clock color={themePalette.hex_3b82f6} size={22} />}
          </View>
          <View style={styles.bannerTextContainer}>
            <Text style={[styles.bannerTitle, { color: colors.text }]}>{hasAmount ? 'Quote ready!' : 'Preparing your quote'}</Text>
            <Text style={[styles.bannerDescription, { color: colors.muted }]}>
              {hasAmount ? `Admin has prepared your quote — ${formatCurrency(numericAmount, effectiveCurrency)} ready for review.` : 'Our German desk is confirming notary and register fees for your structure.'}
            </Text>
          </View>
        </View>

        {/* Status Time Info */}
        <View style={styles.timeInfoContainer}>
          <View style={[styles.blueDot, hasAmount && { backgroundColor: themePalette.hex_10b981 }]} />
          <Text style={[styles.timeInfoText, { color: colors.muted }]}>
            {hasAmount ? <><Text style={[styles.boldTimeText, { color: themePalette.hex_10b981 }]}>Ready to review</Text> · tap View Quote below</> : <>Typically ready within <Text style={styles.boldTimeText}>2 hours</Text> · submitted 47 min ago</>}
          </Text>
        </View>

        {/* Section Header with small refresh for quote API */}
        <View style={styles.sectionHeaderContainer}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>YOUR SUBMISSION</Text>
          <View style={[styles.sectionHeaderLine, { backgroundColor: colors.border }]} />
          <TouchableOpacity
            onPress={refreshQuote}
            disabled={refreshing || loadingQuote}
            style={[styles.smallRefreshBtn, { borderColor: colors.border, backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_1e293b, opacity: refreshing || loadingQuote ? 0.6 : 1 }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {refreshing ? <ActivityIndicator size="small" color={themePalette.hex_eab308} /> : <RefreshCw size={16} color={themePalette.hex_eab308} />}
          </TouchableOpacity>
        </View>

        {/* Submission Details Card */}
        <View style={[styles.card, { backgroundColor: isLight ? themePalette.hex_ffffff : themePalette.hex_0f1a30, borderColor: colors.border }]}>
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.muted }]}>Company</Text>
            <Text style={[styles.value, { color: colors.text }, companyVal === '—' ? styles.emptyValue : styles.goldText]}>{companyVal}</Text>
          </View>
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.muted }]}>Jurisdiction</Text>
            <Text style={[styles.value, { color: colors.text }, jurisdictionVal === '—' ? styles.emptyValue : null]}>{jurisdictionVal}</Text>
          </View>
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.muted }]}>Structure</Text>
            <Text style={[styles.value, { color: colors.text }, structureVal === '—' ? styles.emptyValue : null]}>{structureVal}</Text>
          </View>
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.muted }]}>Shareholders</Text>
            <Text style={[styles.value, { color: colors.text }, shareholdersVal === '—' ? styles.emptyValue : null]}>{shareholdersVal}</Text>
          </View>
          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <Text style={[styles.label, { color: colors.muted }]}>Order ref</Text>
            <Text style={[styles.value, { color: colors.text }, orderRefVal === '—' ? styles.emptyValue : null]}>{orderRefVal}</Text>
          </View>
        </View>

        {/* Timeline - progressive */}
        <View style={styles.timelineContainer}>
          {/* Step 1: Details submitted */}
          <View style={styles.timelineItem}>
            <View style={styles.timelineLeftColumn}>
              <View style={[styles.stepCircle, isStep1Done ? styles.stepCircleCompleted : styles.stepCirclePending, !isStep1Done ? { borderColor: colors.border } : null]}>
                <Check color={isStep1Done ? themePalette.hex_10b981 : isLight ? themePalette.rgba_0_0_0_0_25 : themePalette.rgba_255_255_255_0_25} size={isStep1Done ? 14 : 12} />
              </View>
              <View style={[styles.timelineLine, isStep1Done ? styles.timelineLineCompleted : styles.timelineLinePending, !isStep1Done ? { backgroundColor: colors.border } : null]} />
            </View>
            <View style={styles.timelineContent}>
              <Text style={[styles.stepTitle, { color: colors.text }, !isStep1Done && styles.stepTitlePending, !isStep1Done && { color: colors.muted }]}>Details submitted</Text>
              <Text style={[styles.stepDescription, { color: colors.muted }]}>{isStep1Done ? 'Company and founder information received.' : 'Company and founder information will appear here once submitted.'}</Text>
              {isStep1Done && hasSubmission ? <Text style={[styles.stepDate, { color: colors.muted }]}>Just now</Text> : null}
            </View>
          </View>

          {/* Step 2: Quote being prepared */}
          <View style={styles.timelineItem}>
            <View style={styles.timelineLeftColumn}>
              <View style={[styles.stepCircle, isStep2Active ? styles.stepCircleActive : isStep2Done ? styles.stepCircleCompleted : styles.stepCirclePending, !isStep2Active && !isStep2Done ? { borderColor: colors.border } : null]}>
                {isStep2Active ? <View style={styles.activeDot} /> : isStep2Done ? <Check color={themePalette.hex_10b981} size={14} /> : null}
              </View>
              <View style={[styles.timelineLine, isStep2Done ? styles.timelineLineCompleted : styles.timelineLinePending, !isStep2Done ? { backgroundColor: colors.border } : null]} />
            </View>
            <View style={styles.timelineContent}>
              <Text style={[styles.stepTitle, { color: colors.text }, !isStep2Active && !isStep2Done && styles.stepTitlePending, !isStep2Active && !isStep2Done && { color: colors.muted }]}>Quote being prepared</Text>
              <Text style={[styles.stepDescription, { color: colors.muted }]}>Confirming notary, register and translation costs specific to your case.</Text>
              {isStep2Active ? <View style={styles.inProgressBadge}><Text style={styles.inProgressText}>In progress</Text></View> : null}
            </View>
          </View>

          {/* Step 3: Review & approve */}
          <View style={styles.timelineItem}>
            <View style={styles.timelineLeftColumn}>
              <View style={[styles.stepCircle, isStep3Active ? styles.stepCircleActive : isStep3Done ? styles.stepCircleCompleted : styles.stepCirclePending, !isStep3Active && !isStep3Done ? { borderColor: colors.border } : null]}>
                {isStep3Active ? <View style={styles.activeDot} /> : isStep3Done ? <Check color={themePalette.hex_10b981} size={14} /> : <Check color={isLight ? themePalette.rgba_0_0_0_0_35 : themePalette.rgba_255_255_255_0_35} size={12} />}
              </View>
              <View style={[styles.timelineLine, isStep3Done ? styles.timelineLineCompleted : styles.timelineLinePending, !isStep3Done ? { backgroundColor: colors.border } : null]} />
            </View>
            <View style={styles.timelineContent}>
              <Text style={[styles.stepTitle, { color: colors.text }, !isStep3Active && !isStep3Done && styles.stepTitlePending, !isStep3Active && !isStep3Done && { color: colors.muted }]}>Review & approve</Text>
              <Text style={[styles.stepDescription, { color: colors.muted }]}>You approve the quote before anything is charged.</Text>
              {isStep3Active ? <View style={styles.inProgressBadge}><Text style={styles.inProgressText}>In progress</Text></View> : null}
            </View>
          </View>

          {/* Step 4: Filing begins */}
          <View style={styles.timelineItem}>
            <View style={styles.timelineLeftColumn}>
              <View style={[styles.stepCircle, isStep4Active ? styles.stepCircleActive : isStep4Done ? styles.stepCircleCompleted : styles.stepCirclePending, !isStep4Active && !isStep4Done ? { borderColor: colors.border } : null]}>
                {isStep4Active ? <View style={styles.activeDot} /> : isStep4Done ? <Check color={themePalette.hex_10b981} size={14} /> : null}
              </View>
            </View>
            <View style={styles.timelineContent}>
              <Text style={[styles.stepTitle, { color: colors.text }, !isStep4Active && !isStep4Done && styles.stepTitlePending, !isStep4Active && !isStep4Done && { color: colors.muted }]}>Filing begins</Text>
              <Text style={[styles.stepDescription, { color: colors.muted }]}>Shareholder details, KYC, then submission.</Text>
              {isStep4Active ? <View style={styles.inProgressBadge}><Text style={styles.inProgressText}>In progress</Text></View> : null}
            </View>
          </View>
        </View>

        {/* Action Button - enable only when admin quote amount filled */}
        <TouchableOpacity
          disabled={!isNextEnabled}
          style={[styles.nextButton, { backgroundColor: isNextEnabled ? bottomButtonBg : colors.border, opacity: isNextEnabled ? 1 : 0.6 }]}
          activeOpacity={0.85}
          onPress={isNextEnabled ? () => (onNextPress ? onNextPress(effectiveQuote) : onMessagePress?.(effectiveQuote)) : undefined}
        >
          {loadingQuote ? <ActivityIndicator size="small" color={isNextEnabled ? colors.buttonText : colors.muted} style={{ marginRight: s(8) }} /> : null}
          <Text style={[styles.nextButtonText, { color: isNextEnabled ? colors.buttonText : colors.muted }]}>{loadingQuote ? 'Loading quote...' : isNextEnabled ? 'View Quote' : 'Awaiting Quote'}</Text>
          {!loadingQuote && <ArrowRight color={isNextEnabled ? colors.buttonText : colors.muted} size={18} style={{ marginLeft: s(8) }} />}
        </TouchableOpacity>
        {!isNextEnabled && !loadingQuote && (
          <Text style={[styles.footerText, { color: colors.muted, marginTop: 8 }]}>
            Admin will add quote amount soon
          </Text>
        )}


        {/* Footer Text */}
        <Text style={[styles.footerText, { color: colors.muted }]}>We'll notify you by email and push</Text>

      </ScrollView>
    </View>
  );
};

const styles = makeThemeStyles(() => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: themePalette.hex_070d1e,
  },
  scrollContent: {
    paddingHorizontal: s(12),
    paddingBottom: s(30),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: s(20),
    paddingHorizontal: s(20),
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: themePalette.rgba_255_255_255_0_05,
    borderWidth: 1,
    borderColor: themePalette.rgba_255_255_255_0_1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    marginBottom: s(20),
  },
  mainTitle: {
    color: themePalette.hex_ffffff,
    fontSize: font.display,
    fontWeight: '400',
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
  italicTitle: {
    fontStyle: 'italic',
    color: themePalette.hex_eab308,
    fontWeight: 'normal',
  },
  subTitle: {
    color: themePalette.hex_94a3b8,
    fontSize: font.base,
    marginTop: s(6),
  },
  statusBanner: {
    flexDirection: 'row',
    backgroundColor: themePalette.hex_0f1a30,
    borderRadius: 14,
    padding: s(16),
    borderWidth: 1,
    borderColor: themePalette.rgba_59_130_246_0_2,
    marginBottom: s(16),
  },
  bannerIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: themePalette.rgba_59_130_246_0_15,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: s(14),
  },
  bannerTextContainer: {
    flex: 1,
  },
  bannerTitle: {
    color: themePalette.hex_ffffff,
    fontSize: font.lg,
    fontWeight: 'bold',
    marginBottom: s(4),
  },
  bannerDescription: {
    color: themePalette.hex_94a3b8,
    fontSize: font.bodySmall,
    lineHeight: 18,
  },
  timeInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: s(25),
  },
  blueDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: themePalette.hex_3b82f6,
    marginRight: s(10),
  },
  timeInfoText: {
    color: themePalette.hex_94a3b8,
    fontSize: font.bodySmall,
  },
  boldTimeText: {
    color: themePalette.hex_3b82f6,
    fontWeight: 'bold',
  },
  sectionHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: s(15),
  },
  sectionTitle: {
    color: themePalette.hex_64748b,
    fontSize: font.sm,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginRight: s(10),
  },
  sectionHeaderLine: {
    flex: 1,
    height: 1,
    backgroundColor: themePalette.rgba_255_255_255_0_08,
  },
  smallRefreshBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: s(8),
  },
  card: {
    backgroundColor: themePalette.hex_0f1a30,
    borderRadius: 16,
    paddingHorizontal: s(18),
    paddingVertical: s(8),
    borderWidth: 1,
    borderColor: themePalette.rgba_255_255_255_0_08,
    marginBottom: s(25),
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: s(12),
    borderBottomWidth: 1,
    borderBottomColor: themePalette.rgba_255_255_255_0_05,
  },
  label: {
    color: themePalette.hex_64748b,
    fontSize: font.base,
  },
  value: {
    color: themePalette.hex_ffffff,
    fontSize: font.base,
    fontWeight: '600',
  },
  goldText: {
    color: themePalette.hex_eab308,
  },
  emptyValue: {
    color: themePalette.hex_475569,
    fontStyle: 'italic',
  },
  timelineContainer: {
    marginBottom: s(25),
    paddingLeft: s(4),
  },
  timelineItem: {
    flexDirection: 'row',
  },
  timelineLeftColumn: {
    alignItems: 'center',
    marginRight: s(15),
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepCircleCompleted: {
    backgroundColor: themePalette.rgba_16_185_129_0_15,
    borderWidth: 1,
    borderColor: themePalette.hex_10b981,
  },
  stepCircleActive: {
    backgroundColor: themePalette.rgba_234_179_8_0_15,
    borderWidth: 1,
    borderColor: themePalette.hex_eab308,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: themePalette.hex_3b82f6,
  },
  inProgressBadge: {
    alignSelf: 'flex-start',
    marginTop: s(8),
    paddingHorizontal: s(10),
    paddingVertical: s(4),
    borderRadius: 20,
    backgroundColor: themePalette.rgba_59_130_246_0_15,
    borderWidth: 1,
    borderColor: themePalette.rgba_59_130_246_0_3,
  },
  inProgressText: {
    color: themePalette.hex_3b82f6,
    fontSize: font.small,
    fontWeight: '600',
  },
  timelineLine: {
    width: 2,
    height: 45,
  },
  timelineLineCompleted: {
    backgroundColor: themePalette.hex_10b981,
  },
  timelineLinePending: {
    backgroundColor: themePalette.rgba_255_255_255_0_12,
  },
  stepCirclePending: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: themePalette.rgba_255_255_255_0_2,
  },
  stepTitlePending: {
    color: themePalette.hex_64748b,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: s(20),
  },
  stepTitle: {
    color: themePalette.hex_ffffff,
    fontSize: font.md,
    fontWeight: 'bold',
    marginBottom: s(4),
  },
  stepDescription: {
    color: themePalette.hex_94a3b8,
    fontSize: font.bodySmall,
    lineHeight: 18,
    marginBottom: s(4),
  },
  stepDate: {
    color: themePalette.hex_64748b,
    fontSize: font.sm,
  },
  nextButton: {
    width: '100%',
    minHeight: s(48),
    flexDirection: 'row',
    backgroundColor: themePalette.hex_eab308,
    borderRadius: 24,
    paddingVertical: s(14),
    alignItems: 'center',
    justifyContent: 'center',
    gap: s(8),
    marginBottom: s(15),
  },
  nextButtonText: {
    fontSize: font.md,
    fontWeight: '700',
  },
  footerText: {
    color: themePalette.hex_64748b,
    fontSize: font.bodySmall,
    textAlign: 'center',
  },
}));

export default OrderDetailsScreen;
