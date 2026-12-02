import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Toast from 'react-native-toast-message';
import { font } from '../../../../theme/typography';
import { s } from '../../../../theme/responsive';
import { useThemeColors } from '../../../../theme/colors';
import { makeStyles } from './companyDetailsStyles';
import {
  buildTimeline,
  formatDate,
  formatDateTime,
  formatLabel,
  getAddonComplianceItems,
  getAgentAddressItem,
  getFilingMeta,
} from '../utils/companyDetails';

const getItem = (compliance, keys = []) => {
  if (!compliance) return null;
  for (let i = 0; i < keys.length; i += 1) {
    const value = compliance[keys[i]];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      if (Object.keys(value).length) return value;
    }
  }
  return null;
};

const addOneYearToDate = dateStr => {
  if (!dateStr) return null;
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return null;
    d.setFullYear(d.getFullYear() + 1);
    return d;
  } catch (e) {
    return null;
  }
};

const getStatusPillStyle = (tone, styles) => {
  if (tone === 'green') {
    return {
      pill: styles.webPillGreen,
      text: styles.webPillTextGreen,
    };
  }
  if (tone === 'amber') {
    return {
      pill: styles.webPillAmber,
      text: styles.webPillTextAmber,
    };
  }
  if (tone === 'red') {
    return {
      pill: styles.webPillRed,
      text: styles.webPillTextRed,
    };
  }
  return {
    pill: styles.webPillGray,
    text: styles.webPillTextGray,
  };
};

const CORE_STATUS_OPTIONS = [
  { label: 'Pending', value: 'pending' },
  { label: 'Complete', value: 'completed' },
  { label: 'Client-Managed', value: 'Client-Managed' },
  { label: 'Active', value: 'active' },
  { label: 'Expiring Soon', value: 'expiring_soon' },
  { label: 'Expired', value: 'expired' },
  { label: 'Overdue', value: 'overdue' },
];

const FOUNDER_STATUS_OPTIONS = {
  itin: [
    { label: 'Pending', value: 'pending' },
    { label: 'Not Required', value: 'not_required' },
    { label: 'In Progress', value: 'in_progress' },
    { label: 'Filed', value: 'filed' },
    { label: 'Overdue', value: 'overdue' },
  ],
  personalTax: [
    { label: 'Pending', value: 'pending' },
    { label: 'Not Required', value: 'not_required' },
    { label: 'In Progress', value: 'in_progress' },
    { label: 'Filed', value: 'filed' },
    { label: 'Overdue', value: 'overdue' },
  ],
  duns: [
    { label: 'Pending', value: 'pending' },
    { label: 'Enrolled', value: 'enrolled' },
    { label: 'Overdue', value: 'overdue' },
  ],
};

const getStatusOptions = type =>
  FOUNDER_STATUS_OPTIONS[type] || CORE_STATUS_OPTIONS;

const getLatestUniqueHistory = (history, sectionKey) => {
  const sectionKeys = Array.isArray(sectionKey) ? sectionKey : [sectionKey];
  const keys = sectionKeys.filter(Boolean);
  const latestByDueDate = new Map();
  history.forEach(entry => {
    const key = keys.find(
      candidate =>
        entry?.[candidate] && typeof entry[candidate] === 'object',
    );
    const filing = key ? entry[key] : null;
    if (!filing?.dueDate) return;
    const dueDate = new Date(filing.dueDate);
    if (Number.isNaN(dueDate.getTime())) return;
    const dueKey = dueDate.toISOString();
    const current = latestByDueDate.get(dueKey);
    if (!current || Number(entry?.version || 0) > Number(current.version || 0)) {
      latestByDueDate.set(dueKey, { ...entry, filing });
    }
  });
  return Array.from(latestByDueDate.values()).sort(
    (first, second) =>
      Number(second?.version || 0) - Number(first?.version || 0),
  );
};

const CompanyTimelineTab = ({
  company,
  compliance,
  complianceHistory = [],
  historyLoading = false,
  historyError = '',
  onRetryHistory,
  onRenewCompliance,
}) => {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const ui = useMemo(
    () =>
      StyleSheet.create({
        overlay: {
          flex: 1,
          justifyContent: 'center',
          padding: s(16),
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
        },
        card: {
          maxHeight: '85%',
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
        },
        header: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: s(16),
          paddingVertical: s(12),
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        title: {
          flex: 1,
          marginRight: 12,
          fontSize: font.lg,
          fontWeight: '700',
          color: colors.text,
        },
        body: {
          paddingHorizontal: s(16),
          paddingVertical: s(12),
        },
        fieldLabel: {
          marginBottom: 6,
          fontSize: font.sm,
          fontWeight: '700',
          color: colors.text,
        },
        input: {
          height: 44,
          borderRadius: 9,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.sheet,
          paddingHorizontal: s(10),
          fontSize: font.base,
          color: colors.text,
          marginBottom: 14,
        },
        pickerWrap: {
          height: 44,
          borderRadius: 9,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.sheet,
          justifyContent: 'center',
          marginBottom: 14,
        },
        picker: {
          height: 44,
          width: '100%',
          color: colors.text,
        },
        errorText: {
          fontSize: font.small,
          color: colors.danger,
          marginBottom: 10,
        },
        footer: {
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: s(16),
          paddingVertical: s(12),
          borderTopWidth: 1,
          borderTopColor: colors.border,
        },
        button: {
          flex: 1,
          height: 42,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 9,
          borderWidth: 1,
          borderColor: colors.border,
        },
        primaryButton: {
          borderColor: colors.accent,
          backgroundColor: colors.accent,
        },
        buttonText: {
          fontSize: font.sm,
          fontWeight: '700',
          color: colors.text,
        },
        primaryButtonText: {
          color: colors.surface,
        },
        emptyText: {
          fontSize: font.base,
          color: colors.muted,
          textAlign: 'center',
          paddingVertical: 24,
        },
      }),
    [colors],
  );
  const timeline = useMemo(() => buildTimeline(company), [company]);
  const addonCompliance = useMemo(
    () => getAddonComplianceItems(compliance),
    [compliance],
  );
  const addonItems = addonCompliance.filter(entry => entry.item);
  const [renewModal, setRenewModal] = useState(null);
  const [renewForm, setRenewForm] = useState({
    applicableYear: '',
    dueDate: '',
    number: '',
    status: 'pending',
  });
  const [renewError, setRenewError] = useState('');
  const [savingRenewal, setSavingRenewal] = useState(false);
  const [historyModal, setHistoryModal] = useState(null);
  const filingHistory = useMemo(
    () => [
      {
        key: 'annualFiling',
        title: 'State Filing',
        entries: getLatestUniqueHistory(complianceHistory, 'annualFiling'),
      },
      {
        key: 'federalTaxFiling',
        title: 'Federal Filing',
        entries: getLatestUniqueHistory(complianceHistory, 'federalTaxFiling'),
      },
      {
        key: 'resident',
        title: 'Agent & Address',
        entries: getLatestUniqueHistory(complianceHistory, 'resident'),
      },
      {
        key: 'itin',
        title: 'ITIN Application',
        entries: getLatestUniqueHistory(complianceHistory, [
          'itin',
          'itinApplication',
        ]),
      },
      {
        key: 'personalTax',
        title: 'Personal Tax Filing',
        entries: getLatestUniqueHistory(complianceHistory, [
          'personalTax',
          'personalTaxFiling',
          'personalFiling',
        ]),
      },
      {
        key: 'eVerifyDuns',
        title: 'E-Verify & DUNS',
        entries: getLatestUniqueHistory(complianceHistory, [
          'eVerifyDuns',
          'eVerify',
          'duns',
          'eVerifyAndDuns',
          'form5472',
        ]),
      },
    ],
    [complianceHistory],
  );

  const federalItem = getItem(compliance, [
    'federalTaxFiling',
    'federalFiling',
  ]);
  const annualItem = getItem(compliance, ['annualFiling', 'stateFiling']);
  const agentItem = getAgentAddressItem(compliance);

  const handleAction = label => {
    Alert.alert(label, 'This action is available in the web app.');
  };

  const openRenewModal = ({ type, title, item, isCore }) => {
    const status = getFilingMeta(item).label;
    const statusOption = getStatusOptions(type).find(
      option => option.label.toLowerCase() === status.toLowerCase(),
    );
    setRenewForm({
      applicableYear: isCore
        ? String(item?.applicableYear || '')
        : String(item?.applicableYear || item?.filingYear || ''),
      dueDate: String(
        item?.dueDate ||
          item?.renewalDueDate ||
          item?.personalTaxDate ||
          item?.boirNoDate ||
          '',
      ),
      number: String(
        item?.itinNumber ||
          item?.dunsNumber ||
          item?.number ||
          item?.personalTaxDate ||
          item?.dueDate ||
          '',
      ),
      status: statusOption?.value || 'pending',
    });
    setRenewError('');
    setRenewModal({ type, title, isCore });
  };

  const openHistoryModal = ({ type, title }) => {
    const groupKey =
      type === 'federal'
        ? 'federalTaxFiling'
        : type === 'annual'
        ? 'annualFiling'
        : type === 'agent'
        ? 'resident'
        : type;
    const group = filingHistory.find(entry => entry.key === groupKey);
    setHistoryModal({
      type,
      title,
      entries: group?.entries || [],
    });
  };

  const closeRenewModal = () => {
    if (savingRenewal) return;
    setRenewModal(null);
    setRenewError('');
  };

  const handleSaveRenewal = async () => {
    if (!renewModal || !onRenewCompliance) {
      Toast.show({
        type: 'error',
        text1: 'Renewal is not available in this view.',
      });
      return;
    }
    const { type, isCore } = renewModal;
    if (!isCore && type !== 'duns' && !renewForm.applicableYear.trim()) {
      setRenewError('Filing year is required.');
      return;
    }
    if (!isCore && !renewForm.number.trim()) {
      setRenewError(
        type === 'duns' ? 'DUNS number is required.' : 'Value is required.',
      );
      return;
    }
    if (isCore && !renewForm.dueDate.trim()) {
      setRenewError('Due date is required.');
      return;
    }

    setSavingRenewal(true);
    setRenewError('');
    try {
      await onRenewCompliance({
        type,
        values: {
          applicableYear: renewForm.applicableYear.trim(),
          dueDate: renewForm.dueDate.trim(),
          number: renewForm.number.trim(),
          status: renewForm.status,
        },
      });
      setRenewModal(null);
      Toast.show({ type: 'success', text1: 'Compliance renewed' });
    } catch (actionError) {
      setRenewError(
        actionError?.message || 'Failed to renew compliance. Please try again.',
      );
    } finally {
      setSavingRenewal(false);
    }
  };

  const renderCoreCard = (config, index) => {
    const item = config.item;
    if (!item) return null;
    const meta = getFilingMeta(item);
    const pill = getStatusPillStyle(meta.tone, styles);
    const statusKey = String(item?.status || '')
      .toLowerCase()
      .replace(/_/g, ' ');
    const isCompleted = statusKey.includes('completed');
    const isClientManaged =
      statusKey.includes('client') && statusKey.includes('managed');

    if (config.type === 'agent') {
      const dueDate = item?.dueDate || item?.renewalDueDate;
      return (
        <View
          key={config.key}
          style={[styles.webCard, index > 0 && styles.webCardSpacing]}
        >
          <View style={styles.webCardHeader}>
            <View style={styles.webCardTitleRow}>
              <View style={[styles.webIconCircle, styles.webIconCirclePurple]}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color={colors.palette.hex_a78bfa}
                />
              </View>
              <View style={styles.webCardTitleWrap}>
                <Text style={styles.webCardTitle}>
                  Registered Agent & Address
                </Text>
                <Text style={styles.webCardSubtitle}>
                  Registered agent + address service
                </Text>
              </View>
            </View>
            <View style={[styles.webPill, pill.pill]}>
              <Text style={[styles.webPillText, pill.text]}>
                {isClientManaged ? 'Client-Managed' : meta.label}
              </Text>
            </View>
          </View>
          <View style={styles.webCardBody}>
            <View style={styles.webInfoRow}>
              <Text style={styles.webInfoLabel}>Applicable Year</Text>
              <Text style={styles.webInfoValue}>
                {item?.applicableYear || 'Not set'}
              </Text>
            </View>
            <View style={styles.webInfoRow}>
              <Text style={styles.webInfoLabel}>Renewal Due</Text>
              <Text style={styles.webInfoValue}>
                {dueDate ? formatDate(dueDate) : 'Not set'}
              </Text>
            </View>
          </View>
          <View style={styles.webCardActions}>
            <TouchableOpacity
              style={styles.webActionPrimary}
              activeOpacity={0.8}
              onPress={() =>
                openRenewModal({
                  type: 'agent',
                  title: 'Registered Agent & Address',
                  item,
                  isCore: true,
                })
              }
            >
              <Text style={styles.webActionPrimaryText}>Renew</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.webActionSecondary}
              activeOpacity={0.8}
              onPress={() =>
                openHistoryModal({
                  type: 'agent',
                  title: 'Registered Agent & Address',
                })
              }
            >
              <Text style={styles.webActionSecondaryText}>History</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    const dueDate = item?.dueDate;
    const nextDue = isCompleted && dueDate ? addOneYearToDate(dueDate) : null;

    return (
      <View
        key={config.key}
        style={[styles.webCard, index > 0 && styles.webCardSpacing]}
      >
        <View style={styles.webCardHeader}>
          <View style={styles.webCardTitleRow}>
            <View style={[styles.webIconCircle, styles.webIconCirclePurple]}>
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={colors.palette.hex_a78bfa}
              />
            </View>
            <View style={styles.webCardTitleWrap}>
              <Text style={styles.webCardTitle}>{config.title}</Text>
              <Text style={styles.webCardSubtitle}>{config.subtitle}</Text>
            </View>
          </View>
          <View style={[styles.webPill, pill.pill]}>
            <Text style={[styles.webPillText, pill.text]}>{meta.label}</Text>
          </View>
        </View>
        <View style={styles.webCardBody}>
          <View style={styles.webInfoRow}>
            <Text style={styles.webInfoLabel}>Applicable Year</Text>
            <Text style={styles.webInfoValue}>
              {item?.applicableYear || 'Not filed'}
            </Text>
          </View>
          <View style={styles.webInfoRow}>
            <Text style={styles.webInfoLabel}>
              {isCompleted ? 'Last Filed' : 'Due Date'}
            </Text>
            <Text
              style={[
                styles.webInfoValue,
                !isCompleted && dueDate && styles.webInfoValueWarn,
              ]}
            >
              {dueDate ? formatDate(dueDate) : 'Not set'}
            </Text>
          </View>
          {nextDue ? (
            <View style={styles.webInfoRow}>
              <Text style={styles.webInfoLabel}>Next Due</Text>
              <Text style={styles.webInfoValue}>{formatDate(nextDue)}</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.webCardActions}>
          <TouchableOpacity
            style={styles.webActionPrimary}
            activeOpacity={0.8}
              onPress={() =>
                openRenewModal({
                  type: config.type,
                  title: config.title,
                  item,
                  isCore: true,
                })
              }
            >
              <Text style={styles.webActionPrimaryText}>Renew</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.webActionSecondary}
              activeOpacity={0.8}
              onPress={() =>
                openHistoryModal({ type: config.type, title: config.title })
              }
            >
              <Text style={styles.webActionSecondaryText}>History</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
  };

  const renderAddonCard = entry => {
    const item = entry.item;
    if (!item) return null;
    const meta = getFilingMeta(item);
    const pill = getStatusPillStyle(meta.tone, styles);
    const dueDate = item?.dueDate || item?.renewalDueDate;
    const filingYearLabel = 'Filing Year';
    const bottomLabel =
      entry.key === 'itin'
        ? 'ITIN number'
        : entry.key === 'personalTax'
        ? 'Renewal Date'
        : 'Renewal Date';

    return (
      <View key={entry.key} style={styles.webAddonCard}>
        <View style={styles.webCardHeader}>
          <View style={styles.webCardTitleRow}>
            <View style={[styles.webIconCircle, styles.webIconCirclePurple]}>
              <Ionicons
                name={
                  entry.key === 'itin'
                    ? 'key-outline'
                    : entry.key === 'personalTax'
                    ? 'receipt-outline'
                    : 'ribbon-outline'
                }
                size={18}
                color={colors.palette.hex_a78bfa}
              />
            </View>
            <View style={styles.webCardTitleWrap}>
              <Text style={styles.webCardTitle} numberOfLines={1}>
                {entry.title}
              </Text>
              <Text style={styles.webCardSubtitle} numberOfLines={1}>
                {entry.title === 'ITIN Application'
                  ? 'ITIN Application filing'
                  : entry.title === 'Personal Tax Filing'
                  ? 'Personal Tax Filing'
                  : entry.title === 'E-Verify & DUNS'
                  ? 'E-Verify & DUNS service'
                  : entry.title}
              </Text>
            </View>
          </View>
          <View style={[styles.webPill, pill.pill]}>
            <Text style={[styles.webPillText, pill.text]}>{meta.label}</Text>
          </View>
        </View>
        <View style={styles.webCardBody}>
          <View style={styles.webInfoRow}>
            <Text style={styles.webInfoLabel}>{filingYearLabel}</Text>
            <Text style={styles.webInfoValue}>
              {item?.applicableYear || 'Not filed'}
            </Text>
          </View>
          <View style={styles.webInfoRow}>
            <Text style={styles.webInfoLabel}>{bottomLabel}</Text>
            <Text style={styles.webInfoValue}>
              {entry.key === 'itin'
                ? item?.itinNumber || 'Not set'
                : dueDate
                ? formatDate(dueDate)
                : 'Not set'}
            </Text>
          </View>
        </View>
        <View style={styles.webCardActions}>
          <TouchableOpacity
            style={styles.webActionPrimary}
            activeOpacity={0.8}
              onPress={() =>
                openRenewModal({
                  type: entry.key,
                  title: entry.title,
                  item,
                  isCore: false,
                })
              }
            >
              <Text style={styles.webActionPrimaryText}>Renew</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.webActionSecondary}
              activeOpacity={0.8}
              onPress={() =>
                openHistoryModal({ type: entry.key, title: entry.title })
              }
            >
              <Text style={styles.webActionSecondaryText}>History</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
  };

  return (
    <View>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Timeline & Filings</Text>
        <TouchableOpacity onPress={() => handleAction('Edit History')}>
          <Text style={styles.linkText}>Edit History</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.timelineSectionHeader}>
        <Text style={styles.timelineSectionHeading}>
          Core Compliance Services
        </Text>
        <View style={styles.criticalPill}>
          <Text style={styles.criticalPillText}>Critical</Text>
        </View>
      </View>

      {(() => {
        const coreCards = [
          federalItem && {
            key: 'federal',
            type: 'federal',
            title: 'Federal Filing',
            subtitle: 'Annual compliance filing',
            item: federalItem,
          },
          annualItem && {
            key: 'annual',
            type: 'annual',
            title: 'State Filing',
            subtitle: 'State compliance filing',
            item: annualItem,
          },
          agentItem && {
            key: 'agent',
            type: 'agent',
            item: agentItem,
          },
        ].filter(Boolean);

        if (!coreCards.length) {
          return (
            <View style={styles.emptyBox}>
              <Ionicons
                name="document-text-outline"
                size={32}
                color={colors.subtle}
              />
              <Text style={styles.emptyText}>No compliance data available</Text>
            </View>
          );
        }

        return coreCards.map((config, index) => (
          <View
            key={config.key}
            style={index > 0 ? styles.webCardSpacing : null}
          >
            {renderCoreCard(config, index)}
          </View>
        ));
      })()}

      {addonItems.length > 0 ? (
        <View>
          <Text style={[styles.sectionTitle, styles.addonSectionTitle]}>
            Add-on Compliance Services
          </Text>
          <View>{addonItems.map(entry => renderAddonCard(entry))}</View>
        </View>
      ) : null}

      <View style={[styles.sectionHeaderRow, styles.detailsHeaderRow]}>
        <Text style={styles.sectionTitle}>Compliance Filing History</Text>
      </View>
      {historyLoading ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>Loading filing history...</Text>
        </View>
      ) : historyError ? (
        <View style={styles.emptyBox}>
          <Text style={styles.activityErrorText}>{historyError}</Text>
          {onRetryHistory ? (
            <TouchableOpacity
              style={styles.activityRetryButton}
              activeOpacity={0.8}
              onPress={onRetryHistory}
            >
              <Text style={styles.activityRetryText}>Try again</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : filingHistory.some(group => group.entries.length) ? (
        filingHistory.map(group => {
          if (!group.entries.length) return null;
          return (
            <View key={group.key} style={styles.filingHistoryGroup}>
              <Text style={styles.filingHistoryTitle}>{group.title}</Text>
              {group.entries.map((entry, index) => {
                const filing = entry.filing;
                const meta = getFilingMeta(filing);
                const pill = getStatusPillStyle(meta.tone, styles);
                const dueDate = new Date(filing.dueDate);
                return (
                  <View
                    key={entry._id || `${group.key}-${filing.dueDate}-${index}`}
                    style={[
                      styles.filingHistoryRow,
                      index === group.entries.length - 1 &&
                        styles.filingHistoryRowLast,
                    ]}
                  >
                    <View style={styles.filingHistoryDetails}>
                      <Text style={styles.filingHistoryYear}>
                        {filing.applicableYear ||
                          (Number.isNaN(dueDate.getTime())
                            ? 'Year not set'
                            : dueDate.getFullYear())}
                      </Text>
                      <Text style={styles.filingHistoryDate}>
                        Due {formatDate(filing.dueDate)}
                      </Text>
                      {entry.changeReason ? (
                        <Text style={styles.filingHistoryReason}>
                          {entry.changeReason}
                        </Text>
                      ) : null}
                    </View>
                    <View style={[styles.webPill, pill.pill]}>
                      <Text style={[styles.webPillText, pill.text]}>
                        {meta.label}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          );
        })
      ) : (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>No filing history available</Text>
        </View>
      )}

      <View style={[styles.sectionHeaderRow, styles.detailsHeaderRow]}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
      </View>
      <View style={styles.recentActivityCard}>
        {company?.updatedAt ? (
          <View style={styles.recentActivityRow}>
            <View style={styles.recentActivityIconWrap}>
              <Ionicons name="checkmark-circle" size={18} color={colors.palette.hex_22c55e} />
            </View>
            <View style={styles.recentActivityTextWrap}>
              <Text style={styles.recentActivityTitle}>Last updated</Text>
              <Text style={styles.recentActivityDate}>
                {formatDateTime(company.updatedAt)}
              </Text>
            </View>
          </View>
        ) : null}
        {company?.createdAt ? (
          <View
            style={[styles.recentActivityRow, styles.recentActivityRowLast]}
          >
            <View style={styles.recentActivityIconWrap}>
              <Ionicons name="time-outline" size={18} color={colors.accent} />
            </View>
            <View style={styles.recentActivityTextWrap}>
              <Text style={styles.recentActivityTitle}>Created on</Text>
              <Text style={styles.recentActivityDate}>
                {formatDateTime(company.createdAt)}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <View style={[styles.sectionHeaderRow, styles.detailsHeaderRow]}>
        <Text style={styles.sectionTitle}>Status Timeline</Text>
      </View>

      {timeline.length ? (
        <View style={styles.timelineWrap}>
          {timeline.map((entry, index) => {
            const isLast = index === timeline.length - 1;
            return (
              <View key={entry.key} style={styles.timelineItem}>
                <View style={styles.timelineRail}>
                  <View style={styles.timelineDot} />
                  {!isLast ? <View style={styles.timelineLine} /> : null}
                </View>
                <View
                  style={[styles.webIconCircle, styles.webIconCirclePurple]}
                >
                  <View style={styles.timelineTopRow}>
                    <Text style={styles.timelineStatus}>
                      {formatLabel(entry.status)}
                    </Text>
                    <Text style={styles.timelineDate}>
                      {formatDateTime(entry.date) || '—'}
                    </Text>
                  </View>
                  {entry.note ? (
                    <Text style={styles.timelineNote}>{entry.note}</Text>
                  ) : null}
                  {entry.actor ? (
                    <Text style={styles.timelineActor}>By {entry.actor}</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.emptyBox}>
          <Ionicons name="time-outline" size={32} color={colors.subtle} />
          <Text style={styles.emptyText}>No status updates yet</Text>
        </View>
      )}

      <Modal
        visible={Boolean(renewModal)}
        transparent
        animationType="fade"
        onRequestClose={closeRenewModal}>
        <View style={ui.overlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={ui.card}>
            <View style={ui.header}>
              <Text style={ui.title}>Renew {renewModal?.title}</Text>
              <TouchableOpacity
                onPress={closeRenewModal}
                disabled={savingRenewal}
                hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={ui.body}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {renewModal?.isCore ? (
                renewModal.type === 'federal' ||
                renewModal.type === 'annual' ? (
                  <>
                    <Text style={ui.fieldLabel}>Filing Year</Text>
                    <TextInput
                      style={ui.input}
                      value={renewForm.applicableYear}
                      onChangeText={value =>
                        setRenewForm(current => ({
                          ...current,
                          applicableYear: value,
                        }))
                      }
                      placeholder="e.g. 2026"
                      placeholderTextColor={colors.inputPlaceholder}
                      keyboardType="numeric"
                      editable={!savingRenewal}
                    />
                  </>
                ) : null
              ) : renewModal?.type !== 'duns' ? (
                <>
                  <Text style={ui.fieldLabel}>Filing Year</Text>
                  <TextInput
                    style={ui.input}
                    value={renewForm.applicableYear}
                    onChangeText={value =>
                      setRenewForm(current => ({
                        ...current,
                        applicableYear: value,
                      }))
                    }
                    placeholder="e.g. 2026"
                    placeholderTextColor={colors.inputPlaceholder}
                    keyboardType="numeric"
                    editable={!savingRenewal}
                  />
                </>
              ) : null}

              <Text style={ui.fieldLabel}>
                {renewModal?.isCore
                  ? renewModal.type === 'agent'
                    ? 'Renewal Date'
                    : 'Due Date'
                  : renewModal?.type === 'itin'
                  ? 'ITIN Number'
                  : renewModal?.type === 'duns'
                  ? 'DUNS Number'
                  : 'Renewal Date'}
              </Text>
              <TextInput
                style={ui.input}
                value={
                  renewModal?.isCore ? renewForm.dueDate : renewForm.number
                }
                onChangeText={value =>
                  setRenewForm(current => ({
                    ...current,
                    [renewModal?.isCore ? 'dueDate' : 'number']: value,
                  }))
                }
                placeholder={
                  renewModal?.isCore ? 'YYYY-MM-DD' : 'Enter value'
                }
                placeholderTextColor={colors.inputPlaceholder}
                editable={!savingRenewal}
              />

              {!renewModal?.isCore ||
              renewModal.type === 'federal' ||
              renewModal.type === 'annual' ||
              renewModal.type === 'agent' ? (
                <>
                  <Text style={ui.fieldLabel}>Status</Text>
                  <View style={ui.pickerWrap}>
                    <Picker
                      selectedValue={renewForm.status}
                      onValueChange={value =>
                        setRenewForm(current => ({ ...current, status: value }))
                      }
                      style={ui.picker}
                      enabled={!savingRenewal}>
                      {getStatusOptions(renewModal?.type).map(option => (
                        <Picker.Item
                          key={option.value}
                          label={option.label}
                          value={option.value}
                        />
                      ))}
                    </Picker>
                  </View>
                </>
              ) : null}

              {renewError ? (
                <Text style={ui.errorText}>{renewError}</Text>
              ) : null}
            </ScrollView>
            <View style={ui.footer}>
              <TouchableOpacity
                style={ui.button}
                onPress={closeRenewModal}
                disabled={savingRenewal}>
                <Text style={ui.buttonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[ui.button, ui.primaryButton]}
                onPress={handleSaveRenewal}
                disabled={savingRenewal}>
                <Text style={[ui.buttonText, ui.primaryButtonText]}>
                  {savingRenewal ? 'Saving...' : 'Confirm Renewal'}
                </Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal
        visible={Boolean(historyModal)}
        transparent
        animationType="fade"
        onRequestClose={() => setHistoryModal(null)}>
        <View style={ui.overlay}>
          <View style={ui.card}>
            <View style={ui.header}>
              <Text style={ui.title}>{historyModal?.title} History</Text>
              <TouchableOpacity
                onPress={() => setHistoryModal(null)}
                hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={ui.body} showsVerticalScrollIndicator={false}>
              {historyModal?.entries.length ? (
                historyModal.entries.map((entry, index) => {
                  const filing = entry.filing;
                  const meta = getFilingMeta(filing);
                  const pill = getStatusPillStyle(meta.tone, styles);
                  return (
                    <View
                      key={entry._id || `${filing?.dueDate}-${index}`}
                      style={styles.filingHistoryRow}>
                      <View style={styles.filingHistoryDetails}>
                        <Text style={styles.filingHistoryYear}>
                          {filing?.applicableYear || 'Year not set'}
                        </Text>
                        <Text style={styles.filingHistoryDate}>
                          Due {formatDate(filing?.dueDate)}
                        </Text>
                        {entry.changeReason ? (
                          <Text style={styles.filingHistoryReason}>
                            {entry.changeReason}
                          </Text>
                        ) : null}
                      </View>
                      <View style={[styles.webPill, pill.pill]}>
                        <Text style={[styles.webPillText, pill.text]}>
                          {meta.label}
                        </Text>
                      </View>
                    </View>
                  );
                })
              ) : (
                <Text style={ui.emptyText}>
                  No history available for this service.
                </Text>
              )}
            </ScrollView>
            <View style={ui.footer}>
              <TouchableOpacity
                style={[ui.button, ui.primaryButton]}
                onPress={() => setHistoryModal(null)}>
                <Text style={[ui.buttonText, ui.primaryButtonText]}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default CompanyTimelineTab;
