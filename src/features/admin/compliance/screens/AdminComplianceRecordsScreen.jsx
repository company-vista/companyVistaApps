import { font } from '../../../../theme/typography';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppSelector } from '../../../../store/hooks';
import { s } from '../../../../theme/responsive';
import { useThemeColors, useResolvedThemeMode } from '../../../../theme/colors';
import {
  fetchCompanyComplianceHistory,
  fetchCompanyComplianceRecords,
  fetchUkComplianceHistory,
  fetchUkComplianceRecords,
  searchCompanies,
  fetchAllCompanies,
  sendComplianceEmailReminder,
  updateCompanyCompliance,
  updateUkCompliance,
} from '../api/complianceApi';
import {
  COMPLIANCE_MODULES,
  STATUS_FILTERS,
  STATUS_OPTIONS,
  applicableYearToDueDate,
  formatDate,
  formatDateTime,
  getDueUrgency,
  isUkCompany,
  mapRecord,
} from '../complianceModules';

const PAGE_SIZE = 50;

const STATUS_QUERY_MAP = {
  pending: 'pending',
  completed: 'completed',
  'client-managed': 'Client-Managed',
};

const toneConfig = colors => ({
  success: { color: colors.palette.hex_16a34a, backgroundColor: colors.palette.rgba_22_163_74_0_1 },
  warning: { color: colors.palette.hex_b45309, backgroundColor: colors.palette.rgba_245_158_11_0_12 },
  danger: { color: colors.danger, backgroundColor: colors.palette.rgba_220_38_38_0_08 },
  neutral: { color: colors.muted, backgroundColor: colors.sheet },
});

const useStyles = () => {
  const colors = useThemeColors();
  return { colors, styles };
};

const Badge = ({ label, color, backgroundColor }) => (
  <View style={[styles.badge, { backgroundColor }]}>
    <Text style={[styles.badgeText, { color }]}>{label}</Text>
  </View>
);

const StatCard = ({ label, value }) => {
  const { colors } = useStyles();
  return (
    <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.muted }]}>{label}</Text>
    </View>
  );
};

const SubTypeTabs = ({ options, activeKey, onChange }) => {
  const { colors } = useStyles();
  return (
    <View style={styles.tabRow}>
      {options.map(option => {
        const active = option.key === activeKey;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[
              styles.tabChip,
              { backgroundColor: colors.surface, borderColor: colors.border },
              active && {
                backgroundColor: colors.buttonBackground,
                borderColor: colors.buttonBackground,
              },
            ]}>
            <Text
              style={[
                styles.tabChipText,
                { color: colors.muted },
                active && { color: colors.buttonText },
              ]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const HistoryModal = ({ visible, companyName, items, loading, onClose }) => {
  const { colors, styles } = useStyles();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalCard, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <View style={styles.modalHeaderCopy}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Compliance History</Text>
              <Text style={[styles.modalSubtitle, { color: colors.muted }]} numberOfLines={1}>
                {companyName}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.modalClose} accessibilityRole="button">
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>
          {loading ? (
            <View style={styles.modalState}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : items.length === 0 ? (
            <View style={styles.modalState}>
              <Ionicons name="time-outline" size={30} color={colors.subtle} />
              <Text style={[styles.modalStateText, { color: colors.muted }]}>
                No history recorded yet.
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.historyContent}>
              {items.map(item => (
                <View
                  key={item.id}
                  style={[styles.historyRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.historyTop}>
                    <Text style={[styles.historyYear, { color: colors.text }]}>
                      {item.applicableYear || 'Year not set'}
                    </Text>
                    <Text style={[styles.historyDate, { color: colors.muted }]}>
                      {formatDateTime(item.updatedAt)}
                    </Text>
                  </View>
                  <View style={styles.historyMeta}>
                    <Text style={[styles.historyMetaText, { color: colors.muted }]}>
                      Due {formatDate(item.dueDate)}
                    </Text>
                    <Text style={[styles.historyMetaText, { color: colors.subtle }]}>
                      {item.status ? String(item.status).replace(/[_-]+/g, ' ') : 'pending'}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};

const RecordFormModal = ({
  visible,
  mode,
  config,
  fieldKey,
  record,
  token,
  ukCompanies,
  saving,
  onClose,
  onSave,
}) => {
  const { colors, styles } = useStyles();
  const [query, setQuery] = useState('');
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [applicableYear, setApplicableYear] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [filingType, setFilingType] = useState('');
  const [status, setStatus] = useState('pending');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setFormError('');
    setResults([]);
    setQuery('');
    if (mode === 'edit' && record) {
      setSelectedCompany({ _id: record.companyId, companyName: record.companyName });
      setApplicableYear(record.applicableYear ? String(record.applicableYear) : '');
      setDueDate(record.dueDate ? String(record.dueDate).slice(0, 10) : '');
      setNotes(record.notes || '');
      setFilingType(record.filingType || config.defaultFilingType || '');
      setStatus(record.status || 'pending');
    } else {
      setSelectedCompany(null);
      setApplicableYear('');
      setDueDate('');
      setNotes('');
      setFilingType(config.defaultFilingType || '');
      setStatus('pending');
    }
  }, [visible, mode, record, config.defaultFilingType]);

  const handleYearChange = value => {
    setApplicableYear(value);
    if (config.autoDueDate) {
      const computed = applicableYearToDueDate(value);
      if (computed) setDueDate(computed);
    }
  };

  const handleQueryChange = async value => {
    setQuery(value);
    setSelectedCompany(null);
    if (config.source === 'uk') {
      const keyword = value.trim().toLowerCase();
      const pool = ukCompanies || [];
      setResults(
        keyword
          ? pool.filter(company =>
              String(company.companyName || '').toLowerCase().includes(keyword),
            )
          : pool,
      );
      return;
    }
    if (value.trim().length < 2) {
      setResults([]);
      return;
    }
    try {
      setSearching(true);
      const companies = await searchCompanies({ token, keyword: value });
      setResults(companies);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const pickCompany = company => {
    setSelectedCompany({ _id: company._id, companyName: company.companyName });
    setQuery(company.companyName || '');
    setResults([]);
  };

  const handleSubmit = () => {
    if (mode === 'add' && !selectedCompany) {
      setFormError('Please select a company.');
      return;
    }
    if (!applicableYear || !dueDate) {
      setFormError('Applicable year and due date are required.');
      return;
    }
    setFormError('');
    onSave({
      companyId: selectedCompany?._id,
      companyName: selectedCompany?.companyName,
      applicableYear: String(applicableYear).trim(),
      dueDate: String(dueDate).trim(),
      notes,
      filingType,
      status,
      fieldKey,
    });
  };

  const canSearch = mode === 'add';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.modalCard, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <View style={styles.modalHeaderCopy}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {mode === 'add' ? `Add ${config.pageLabel}` : `Edit ${config.pageLabel}`}
              </Text>
              <Text style={[styles.modalSubtitle, { color: colors.muted }]} numberOfLines={1}>
                {selectedCompany?.companyName || 'Select a company and set the schedule'}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.modalClose} accessibilityRole="button">
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">
            {canSearch ? (
              <View style={styles.field}>
                <Text style={[styles.fieldLabel, { color: colors.subtle }]}>Company</Text>
                <View
                  style={[
                    styles.searchBox,
                    { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder },
                  ]}>
                  <Ionicons name="search-outline" size={18} color={colors.subtle} />
                  <TextInput
                    value={query}
                    onChangeText={handleQueryChange}
                    placeholder="Search company by name..."
                    placeholderTextColor={colors.inputPlaceholder}
                    style={[styles.searchInput, { color: colors.text }]}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  {searching ? <ActivityIndicator size="small" color={colors.accent} /> : null}
                </View>
                {selectedCompany ? (
                  <View style={[styles.selectedCompany, { backgroundColor: colors.accentSoft }]}>
                    <Ionicons name="checkmark-circle" size={16} color={colors.accent} />
                    <Text style={[styles.selectedCompanyText, { color: colors.accent }]} numberOfLines={1}>
                      {selectedCompany.companyName}
                    </Text>
                  </View>
                ) : null}
                {results.length > 0 ? (
                  <View style={[styles.searchResults, { borderColor: colors.border }]}>
                    {results.slice(0, 8).map(company => (
                      <Pressable
                        key={company._id}
                        onPress={() => pickCompany(company)}
                        style={[styles.searchResultRow, { borderBottomColor: colors.border }]}>
                        <Ionicons name="business-outline" size={16} color={colors.muted} />
                        <Text style={[styles.searchResultText, { color: colors.text }]} numberOfLines={1}>
                          {company.companyName}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.subtle }]}>Applicable Year</Text>
              <TextInput
                value={applicableYear}
                onChangeText={handleYearChange}
                placeholder="e.g. 2025"
                placeholderTextColor={colors.inputPlaceholder}
                keyboardType="number-pad"
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.inputBorder,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.subtle }]}>Due Date</Text>
              <TextInput
                value={dueDate}
                onChangeText={setDueDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.inputPlaceholder}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.inputBorder,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            {config.supportsFilingType ? (
              <View style={styles.field}>
                <Text style={[styles.fieldLabel, { color: colors.subtle }]}>Filing Type</Text>
                <TextInput
                  value={filingType}
                  onChangeText={setFilingType}
                  placeholder="e.g. Federal Tax Filing"
                  placeholderTextColor={colors.inputPlaceholder}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: colors.inputBackground,
                      borderColor: colors.inputBorder,
                      color: colors.text,
                    },
                  ]}
                />
              </View>
            ) : null}

            {config.supportsStatus ? (
              <View style={styles.field}>
                <Text style={[styles.fieldLabel, { color: colors.subtle }]}>Status</Text>
                <View style={styles.statusOptions}>
                  {STATUS_OPTIONS.map(option => {
                    const active = status === option.key;
                    return (
                      <Pressable
                        key={option.key}
                        onPress={() => setStatus(option.key)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[
                          styles.statusOption,
                          { backgroundColor: colors.surface, borderColor: colors.border },
                          active && {
                            backgroundColor: colors.buttonBackground,
                            borderColor: colors.buttonBackground,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.statusOptionText,
                            { color: colors.muted },
                            active && { color: colors.buttonText },
                          ]}>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {config.supportsNotes ? (
              <View style={styles.field}>
                <Text style={[styles.fieldLabel, { color: colors.subtle }]}>Notes</Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Internal notes..."
                  placeholderTextColor={colors.inputPlaceholder}
                  multiline
                  textAlignVertical="top"
                  style={[
                    styles.textArea,
                    {
                      backgroundColor: colors.inputBackground,
                      borderColor: colors.inputBorder,
                      color: colors.text,
                    },
                  ]}
                />
              </View>
            ) : null}

            {formError ? (
              <Text style={[styles.formError, { color: colors.danger }]}>{formError}</Text>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              disabled={saving}
              accessibilityRole="button"
              style={[
                styles.primaryButton,
                { backgroundColor: colors.buttonBackground },
                saving && styles.buttonDisabled,
              ]}>
              {saving ? (
                <ActivityIndicator size="small" color={colors.buttonText} />
              ) : (
                <Ionicons name="save-outline" size={17} color={colors.buttonText} />
              )}
              <Text style={[styles.primaryButtonText, { color: colors.buttonText }]}>
                {saving ? 'Saving...' : 'Save'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const RecordCard = ({ record, config, onEdit, onHistory, onMarkDone, onEmail, onDelete }) => {
  const { colors } = useStyles();
  const tones = toneConfig(colors);
  const urgency = getDueUrgency(record.dueDate);
  const urgencyTone = tones[urgency.tone] || tones.neutral;

  const statusConfig =
    record.status === 'completed'
      ? { label: 'Completed', color: colors.palette.hex_16a34a, backgroundColor: colors.palette.rgba_22_163_74_0_1 }
      : record.status === 'client-managed'
        ? { label: 'Client-Managed', color: colors.accent, backgroundColor: colors.accentSoft }
        : { label: 'Pending', color: colors.palette.hex_b45309, backgroundColor: colors.palette.rgba_245_158_11_0_12 };

  return (
    <View style={[styles.recordCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.recordHeader}>
        <View style={[styles.recordIcon, { backgroundColor: colors.accentSoft }]}>
          <Ionicons name="business-outline" size={18} color={colors.accent} />
        </View>
        <View style={styles.recordHeaderCopy}>
          <Text style={[styles.recordName, { color: colors.text }]} numberOfLines={1}>
            {record.companyName}
          </Text>
          <Text style={[styles.recordMeta, { color: colors.muted }]} numberOfLines={1}>
            {[record.state || '—', `Year ${record.applicableYear || '—'}`].join(' · ')}
          </Text>
        </View>
      </View>

      <View style={styles.recordBadges}>
        {config.supportsStatus ? (
          <Badge
            label={statusConfig.label}
            color={statusConfig.color}
            backgroundColor={statusConfig.backgroundColor}
          />
        ) : null}
        <Badge
          label={urgency.label}
          color={urgencyTone.color}
          backgroundColor={urgencyTone.backgroundColor}
        />
        <Text style={[styles.recordDue, { color: colors.muted }]}>
          Due {formatDate(record.dueDate)}
        </Text>
      </View>

      {record.notes ? (
        <Text style={[styles.recordNotes, { color: colors.muted }]} numberOfLines={2}>
          {record.notes}
        </Text>
      ) : null}

      <View style={[styles.recordActions, { borderTopColor: colors.border }]}>
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          style={[styles.actionButton, { backgroundColor: colors.sheet }]}>
          <Ionicons name="create-outline" size={15} color={colors.text} />
          <Text style={[styles.actionText, { color: colors.text }]}>Edit</Text>
        </Pressable>
        <Pressable
          onPress={onHistory}
          accessibilityRole="button"
          style={[styles.actionButton, { backgroundColor: colors.sheet }]}>
          <Ionicons name="time-outline" size={15} color={colors.text} />
          <Text style={[styles.actionText, { color: colors.text }]}>History</Text>
        </Pressable>
        {config.supportsEmailReminder ? (
          <Pressable
            onPress={onEmail}
            accessibilityRole="button"
            style={[styles.actionButton, { backgroundColor: colors.accentSoft }]}>
            <Ionicons name="mail-outline" size={15} color={colors.accent} />
            <Text style={[styles.actionText, { color: colors.accent }]}>Email</Text>
          </Pressable>
        ) : null}
        {config.supportsStatus && record.status !== 'completed' ? (
          <Pressable
            onPress={onMarkDone}
            accessibilityRole="button"
            style={[styles.actionButton, { backgroundColor: colors.accentSoft }]}>
            <Ionicons name="checkmark-done-outline" size={15} color={colors.accent} />
            <Text style={[styles.actionText, { color: colors.accent }]}>Done</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={onDelete}
          accessibilityRole="button"
          style={[styles.actionButton, { backgroundColor: colors.palette.rgba_220_38_38_0_08 }]}>
          <Ionicons name="trash-outline" size={15} color={colors.danger} />
          <Text style={[styles.actionText, { color: colors.danger }]}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
};

const AdminComplianceRecordsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const token = useAppSelector(state => state.auth.token);
  const { colors, styles } = useStyles();
  const isDark = useResolvedThemeMode() === 'dark';

  const moduleKey = route.params?.moduleKey || 'annual-filing';
  const config = COMPLIANCE_MODULES[moduleKey] || COMPLIANCE_MODULES['annual-filing'];
  const isUk = config.source === 'uk';

  const [activeSubType, setActiveSubType] = useState(
    isUk ? config.subTypes[0].key : null,
  );
  const fieldKey = isUk ? activeSubType : config.fieldKey;

  const [records, setRecords] = useState([]);
  const [serverStats, setServerStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ukCompanies, setUkCompanies] = useState([]);

  const [formVisible, setFormVisible] = useState(false);
  const [formMode, setFormMode] = useState('add');
  const [formRecord, setFormRecord] = useState(null);
  const [saving, setSaving] = useState(false);

  const [historyVisible, setHistoryVisible] = useState(false);
  const [historyCompany, setHistoryCompany] = useState('');
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const requestPage = useCallback(
    async pageNumber => {
      const params = {
        token,
        complianceType: fieldKey,
        page: pageNumber,
        limit: PAGE_SIZE,
        search: debouncedSearch,
        status: STATUS_QUERY_MAP[statusFilter],
      };
      const result = isUk
        ? await fetchUkComplianceRecords(params)
        : await fetchCompanyComplianceRecords(params);
      const mapped = result.records
        .filter(item => item?.[fieldKey])
        .map(item => mapRecord(item, fieldKey));
      return {
        mapped,
        stats: result.stats || null,
        pages: result.pagination?.pages || 1,
        total: result.pagination?.total ?? mapped.length,
      };
    },
    [token, fieldKey, isUk, debouncedSearch, statusFilter],
  );

  const loadRecords = useCallback(
    async (refresh = false) => {
      if (!fieldKey) return;
      if (refresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const result = await requestPage(1);
        setRecords(result.mapped);
        setServerStats(result.stats);
        setPage(1);
        setTotalPages(result.pages);
        setTotalCount(result.total);
      } catch (loadError) {
        setError(loadError.message);
        setRecords([]);
        setServerStats(null);
        setPage(1);
        setTotalPages(1);
        setTotalCount(0);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fieldKey, requestPage],
  );

  const loadMore = useCallback(async () => {
    if (loading || refreshing || loadingMore) return;
    if (page >= totalPages) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const result = await requestPage(nextPage);
      setRecords(prev => [...prev, ...result.mapped]);
      setPage(nextPage);
      setTotalPages(result.pages);
      setTotalCount(result.total);
    } catch {
      // keep the rows already loaded if a later page fails
    } finally {
      setLoadingMore(false);
    }
  }, [loading, refreshing, loadingMore, page, totalPages, requestPage]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    if (!isUk) return;
    let active = true;
    (async () => {
      try {
        const companies = await fetchAllCompanies({ token });
        if (active) setUkCompanies(companies.filter(isUkCompany));
      } catch {
        if (active) setUkCompanies([]);
      }
    })();
    return () => {
      active = false;
    };
  }, [isUk, token]);

  useFocusEffect(
    useCallback(() => {
      loadRecords();
    }, [loadRecords]),
  );

  const stats = useMemo(() => {
    if (serverStats) {
      return {
        total: serverStats.total ?? records.length,
        dueSoon: serverStats.dueSoon ?? 0,
        expiringSoon: serverStats.expiringSoon ?? 0,
        overdue: serverStats.overdue ?? 0,
      };
    }
    let dueSoon = 0;
    let expiringSoon = 0;
    let overdue = 0;
    records.forEach(record => {
      const urgency = getDueUrgency(record.dueDate);
      if (urgency.key === 'overdue') overdue += 1;
      else if (urgency.key === 'due-soon') dueSoon += 1;
      else if (urgency.key === 'expiring-soon') expiringSoon += 1;
    });
    return { total: records.length, dueSoon, expiringSoon, overdue };
  }, [records, serverStats]);

  const openAdd = () => {
    setFormMode('add');
    setFormRecord(null);
    setFormVisible(true);
  };

  const openEdit = record => {
    setFormMode('edit');
    setFormRecord(record);
    setFormVisible(true);
  };

  const handleSave = async form => {
    const { companyId, applicableYear, dueDate, notes, filingType, status } = form;
    const companyIdToUse = formMode === 'edit' ? formRecord?.companyId : companyId;
    if (!companyIdToUse) {
      Alert.alert('Missing company', 'A company is required to save this record.');
      return;
    }

    const payloadField = {
      applicableYear: Number(applicableYear) || undefined,
      dueDate: dueDate || undefined,
    };
    if (config.supportsStatus) {
      payloadField.status = status || 'pending';
      payloadField.notes = notes || '';
      if (config.supportsFilingType) {
        payloadField.filingType = filingType || config.defaultFilingType;
      }
    }

    const payload = { [form.fieldKey || fieldKey]: payloadField };

    try {
      setSaving(true);
      if (isUk) {
        await updateUkCompliance({ token, companyId: companyIdToUse, payload });
      } else {
        await updateCompanyCompliance({ token, companyId: companyIdToUse, payload });
      }
      setFormVisible(false);
      await loadRecords(true);
    } catch (saveError) {
      Alert.alert('Unable to save', saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkDone = record => {
    const payloadField = {
      applicableYear: Number(record.applicableYear) || undefined,
      dueDate: record.dueDate || undefined,
      status: 'completed',
      notes: record.notes || '',
    };
    if (config.supportsFilingType) {
      payloadField.filingType = record.filingType || config.defaultFilingType;
    }
    const payload = { [fieldKey]: payloadField };
    (async () => {
      try {
        await updateCompanyCompliance({ token, companyId: record.companyId, payload });
        await loadRecords(true);
      } catch (markError) {
        Alert.alert('Unable to update status', markError.message);
      }
    })();
  };

  const handleDelete = record => {
    Alert.alert(
      'Delete record',
      `Delete ${config.deleteLabel} for "${record.companyName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const payload = { [fieldKey]: null };
              if (isUk) {
                await updateUkCompliance({ token, companyId: record.companyId, payload });
              } else {
                await updateCompanyCompliance({ token, companyId: record.companyId, payload });
              }
              await loadRecords(true);
            } catch (deleteError) {
              Alert.alert('Unable to delete', deleteError.message);
            }
          },
        },
      ],
    );
  };

  const handleHistory = async record => {
    setHistoryCompany(record.companyName);
    setHistoryVisible(true);
    setHistoryLoading(true);
    setHistoryItems([]);
    try {
      const items = isUk
        ? await fetchUkComplianceHistory({ token, companyId: record.companyId })
        : await fetchCompanyComplianceHistory({ token, companyId: record.companyId });
      const mapped = items
        .filter(item => item?.[fieldKey])
        .sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt || 0) -
            new Date(a.updatedAt || a.createdAt || 0),
        )
        .map((item, index) => ({
          id: item._id || `${record.companyId}-${index}`,
          applicableYear: item[fieldKey]?.applicableYear,
          dueDate: item[fieldKey]?.dueDate,
          status: item[fieldKey]?.status,
          updatedAt: item.updatedAt || item.createdAt,
        }));
      setHistoryItems(mapped);
    } catch {
      setHistoryItems([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleEmail = record => {
    Alert.alert(
      'Send reminder',
      `Send a compliance reminder email to "${record.companyName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: async () => {
            try {
              const result = await sendComplianceEmailReminder({
                token,
                companyIds: [record.companyId],
              });
              Alert.alert(
                'Reminder sent',
                result?.message || `Reminder email sent to ${record.companyName}.`,
              );
            } catch (emailError) {
              Alert.alert('Unable to send', emailError.message);
            }
          },
        },
      ],
    );
  };

  const listHeader = (
    <View>
      {isUk ? (
        <SubTypeTabs
          options={config.subTypes}
          activeKey={activeSubType}
          onChange={key => {
            setActiveSubType(key);
            setStatusFilter('all');
            setSearchText('');
          }}
        />
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsRow}>
        <StatCard label="Total" value={loading ? '—' : stats.total} />
        <StatCard label="Due Soon" value={loading ? '—' : stats.dueSoon} />
        <StatCard label="Expiring" value={loading ? '—' : stats.expiringSoon} />
        <StatCard label="Overdue" value={loading ? '—' : stats.overdue} />
      </ScrollView>

      <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={19} color={colors.subtle} />
        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search by company or state..."
          placeholderTextColor={colors.inputPlaceholder}
          style={[styles.searchInput, { color: colors.text }]}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchText ? (
          <Pressable onPress={() => setSearchText('')} accessibilityRole="button">
            <Ionicons name="close-circle" size={19} color={colors.subtle} />
          </Pressable>
        ) : null}
      </View>

      {config.supportsStatus ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {STATUS_FILTERS.map(filter => {
            const active = statusFilter === filter.key;
            return (
              <Pressable
                key={filter.key}
                onPress={() => setStatusFilter(filter.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.filterChip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  active && {
                    backgroundColor: colors.buttonBackground,
                    borderColor: colors.buttonBackground,
                  },
                ]}>
                <Text
                  style={[
                    styles.filterText,
                    { color: colors.muted },
                    active && { color: colors.buttonText },
                  ]}>
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={styles.resultsRow}>
        <Text style={[styles.resultsText, { color: colors.muted }]}>
          Showing {records.length} of {totalCount}
        </Text>
        <Pressable
          onPress={openAdd}
          accessibilityRole="button"
          style={[styles.addButton, { backgroundColor: colors.buttonBackground }]}>
          <Ionicons name="add" size={16} color={colors.buttonText} />
          <Text style={[styles.addButtonText, { color: colors.buttonText }]}>Add</Text>
        </Pressable>
      </View>

      {error ? <Text style={[styles.inlineError, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );

  const renderEmptyState = () => {
    if (loading) {
      return (
        <View style={styles.state}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.stateText, { color: colors.muted }]}>Loading records...</Text>
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.state}>
          <Ionicons name="alert-circle-outline" size={32} color={colors.danger} />
          <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
          <Pressable
            onPress={() => loadRecords()}
            accessibilityRole="button"
            style={[styles.retryButton, { backgroundColor: colors.accent }]}>
            <Text style={[styles.retryText, { color: colors.buttonText }]}>Try again</Text>
          </Pressable>
        </View>
      );
    }
    return (
      <View style={styles.state}>
        <Ionicons name="documents-outline" size={34} color={colors.subtle} />
        <Text style={[styles.emptyTitle, { color: colors.muted }]}>No records found</Text>
        <Text style={[styles.emptyText, { color: colors.subtle }]}>
          Add a compliance record or adjust your search.
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.surface}
      />
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, s(12)),
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[styles.backButton, { backgroundColor: colors.sheet }]}>
          <Ionicons name="arrow-back" size={21} color={colors.text} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {config.title}
          </Text>
          <Text style={[styles.subtitle, { color: colors.muted }]} numberOfLines={1}>
            {config.subtitle}
          </Text>
        </View>
      </View>

      <FlatList
        data={records}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <RecordCard
            record={item}
            config={config}
            onEdit={() => openEdit(item)}
            onHistory={() => handleHistory(item)}
            onMarkDone={() => handleMarkDone(item)}
            onEmail={() => handleEmail(item)}
            onDelete={() => handleDelete(item)}
          />
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={renderEmptyState}
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : null
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        contentContainerStyle={[
          styles.listContent,
          records.length === 0 && styles.emptyListContent,
          { paddingBottom: s(24) + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadRecords(true)}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      />

      <RecordFormModal
        visible={formVisible}
        mode={formMode}
        config={config}
        fieldKey={fieldKey}
        record={formRecord}
        token={token}
        ukCompanies={ukCompanies}
        saving={saving}
        onClose={() => setFormVisible(false)}
        onSave={handleSave}
      />

      <HistoryModal
        visible={historyVisible}
        companyName={historyCompany}
        items={historyItems}
        loading={historyLoading}
        onClose={() => setHistoryVisible(false)}
      />
    </View>
  );
};

export default AdminComplianceRecordsScreen;

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: s(8),
    paddingVertical: s(4),
    borderRadius: s(7),
  },
  badgeText: { fontSize: font.tiny, fontWeight: '700' },
  statCard: {
    minWidth: s(88),
    paddingHorizontal: s(14),
    paddingVertical: s(11),
    borderRadius: s(12),
    borderWidth: 0.4,
  },
  statValue: { fontSize: font.xl, fontWeight: '800' },
  statLabel: { fontSize: font.xs, marginTop: s(3) },
  tabRow: { flexDirection: 'row', flexWrap: 'wrap', gap: s(8), marginBottom: s(12) },
  tabChip: {
    minHeight: s(34),
    paddingHorizontal: s(12),
    justifyContent: 'center',
    borderRadius: s(18),
    borderWidth: 0.4,
  },
  tabChipText: { fontSize: font.xs, fontWeight: '600' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalCard: {
    maxHeight: '90%',
    borderTopLeftRadius: s(18),
    borderTopRightRadius: s(18),
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: s(16),
    paddingVertical: s(14),
    borderBottomWidth: 0.4,
  },
  modalHeaderCopy: { flex: 1, marginRight: s(8) },
  modalTitle: { fontSize: font.sm, fontWeight: '800' },
  modalSubtitle: { fontSize: font.xs, marginTop: s(2) },
  modalClose: {
    width: s(34),
    height: s(34),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: s(9),
  },
  modalState: { alignItems: 'center', justifyContent: 'center', padding: s(30) },
  modalStateText: { fontSize: font.sm, marginTop: s(10) },
  historyContent: { padding: s(16), gap: s(10) },
  historyRow: { padding: s(12), borderRadius: s(10), borderWidth: 0.4 },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  historyYear: { fontSize: font.sm, fontWeight: '700' },
  historyDate: { fontSize: font.tiny },
  historyMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: s(6) },
  historyMetaText: { fontSize: font.xs, textTransform: 'capitalize' },
  formContent: { padding: s(16), gap: s(14) },
  field: { gap: s(6) },
  fieldLabel: {
    fontSize: font.tiny,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  searchBox: {
    minHeight: s(44),
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    paddingHorizontal: s(12),
    borderWidth: 0.4,
    borderRadius: s(10),
  },
  searchInput: { flex: 1, fontSize: font.sm, paddingVertical: s(8) },
  selectedCompany: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    paddingHorizontal: s(10),
    paddingVertical: s(8),
    borderRadius: s(8),
  },
  selectedCompanyText: { flex: 1, fontSize: font.xs, fontWeight: '600' },
  searchResults: { borderWidth: 0.4, borderRadius: s(10), overflow: 'hidden' },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    paddingHorizontal: s(12),
    paddingVertical: s(10),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchResultText: { flex: 1, fontSize: font.sm },
  textInput: {
    minHeight: s(44),
    paddingHorizontal: s(12),
    borderRadius: s(10),
    borderWidth: 0.4,
    fontSize: font.sm,
  },
  textArea: {
    minHeight: s(84),
    padding: s(11),
    borderRadius: s(10),
    borderWidth: 0.4,
    fontSize: font.sm,
  },
  statusOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: s(7) },
  statusOption: {
    paddingHorizontal: s(12),
    paddingVertical: s(8),
    borderRadius: s(16),
    borderWidth: 0.4,
  },
  statusOptionText: { fontSize: font.xs, fontWeight: '600' },
  formError: { fontSize: font.xs },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: s(7),
    paddingVertical: s(12),
    borderRadius: s(10),
  },
  primaryButtonText: { fontSize: font.sm, fontWeight: '700' },
  buttonDisabled: { opacity: 0.55 },
  recordCard: {
    padding: s(13),
    marginBottom: s(10),
    borderRadius: s(13),
    borderWidth: 0.4,
  },
  recordHeader: { flexDirection: 'row', alignItems: 'center' },
  recordIcon: {
    width: s(38),
    height: s(38),
    borderRadius: s(10),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: s(10),
  },
  recordHeaderCopy: { flex: 1 },
  recordName: { fontSize: font.sm, fontWeight: '700' },
  recordMeta: { fontSize: font.xs, marginTop: s(2) },
  recordBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: s(7),
    marginTop: s(11),
  },
  recordDue: { fontSize: font.xs },
  recordNotes: { fontSize: font.xs, marginTop: s(9), lineHeight: s(16) },
  recordActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(7),
    marginTop: s(11),
    paddingTop: s(10),
    borderTopWidth: 0.4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(4),
    paddingHorizontal: s(10),
    paddingVertical: s(7),
    borderRadius: s(8),
  },
  actionText: { fontSize: font.xs, fontWeight: '600' },
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: s(16),
    paddingBottom: s(12),
    borderBottomWidth: 1,
  },
  backButton: {
    width: s(38),
    height: s(38),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: s(10),
    marginRight: s(10),
  },
  headerCopy: { flex: 1 },
  title: { fontSize: font.xl, fontWeight: '800' },
  subtitle: { fontSize: font.xs, marginTop: s(2) },
  listContent: { paddingHorizontal: s(16), paddingTop: s(12) },
  emptyListContent: { flexGrow: 1 },
  statsRow: { flexDirection: 'row', gap: s(10), paddingBottom: s(12) },
  footerLoader: { paddingVertical: s(18), alignItems: 'center' },
  filterRow: { flexDirection: 'row', gap: s(8), paddingVertical: s(10) },
  filterChip: {
    minHeight: s(34),
    paddingHorizontal: s(12),
    justifyContent: 'center',
    borderRadius: s(18),
    borderWidth: 0.4,
  },
  filterText: { fontSize: font.xs, fontWeight: '600' },
  resultsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: s(8),
  },
  resultsText: { fontSize: font.xs },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(3),
    paddingHorizontal: s(12),
    paddingVertical: s(7),
    borderRadius: s(8),
  },
  addButtonText: { fontSize: font.xs, fontWeight: '700' },
  inlineError: { fontSize: font.xs, paddingBottom: s(6) },
  state: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: s(24) },
  stateText: { fontSize: font.sm, marginTop: s(10) },
  errorText: { fontSize: font.sm, textAlign: 'center', marginTop: s(10) },
  emptyTitle: { fontSize: font.sm, fontWeight: '600', marginTop: s(10) },
  emptyText: { fontSize: font.xs, marginTop: s(4) },
  retryButton: {
    marginTop: s(12),
    paddingHorizontal: s(16),
    paddingVertical: s(8),
    borderRadius: s(8),
  },
  retryText: { fontSize: font.sm, fontWeight: '600' },
});
