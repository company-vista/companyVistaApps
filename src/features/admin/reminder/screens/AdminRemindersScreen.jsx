import { font } from '../../../../theme/typography';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { s } from '../../../../theme/responsive';
import { useThemeColors } from '../../../../theme/colors';
import { useAppSelector } from '../../../../store/hooks';
import {
  createReminder,
  deleteReminder,
  fetchReminderAdmins,
  fetchReminderCompanies,
  fetchReminders,
  updateReminder,
} from '../api/reminderApi';

const STATUS_META = {
  open: { label: 'Open', color: '#3b82f6', bg: 'rgba(59,130,246,0.15)' },
  pending: { label: 'Pending', color: '#f59e0b', bg: 'rgba(234,179,8,0.15)' },
  processing: { label: 'Processing', color: '#4f46e5', bg: 'rgba(79,70,229,0.15)' },
  complete: { label: 'Complete', color: '#10b981', bg: 'rgba(16,185,129,0.15)' },
  extended: { label: 'Extended', color: '#8b5cf6', bg: 'rgba(139,92,246,0.15)' },
  waiting_for_client_confirmation: {
    label: 'Waiting on Client',
    color: '#ea580c',
    bg: 'rgba(245,158,11,0.14)',
  },
  rejected: { label: 'Rejected', color: '#ef4444', bg: 'rgba(239,68,68,0.15)' },
  superseded: { label: 'Superseded', color: '#64748b', bg: 'rgba(148,163,184,0.2)' },
};
const ALL_STATUSES = Object.keys(STATUS_META);
const PICKABLE_STATUSES = ALL_STATUSES.filter(status => status !== 'superseded');
const RESOLVED_STATUSES = ['complete', 'rejected', 'superseded'];
const statusMeta = value => STATUS_META[value] || STATUS_META.open;

const RECURRENCE_OPTIONS = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];
const recurrenceLabel = value =>
  RECURRENCE_OPTIONS.find(option => option.value === value)?.label || '';

const LINK_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'specific', label: 'Specific' },
  { value: 'group', label: 'Group' },
];

const MONTH_OPTIONS = [
  { value: '1', label: 'Jan' },
  { value: '2', label: 'Feb' },
  { value: '3', label: 'Mar' },
  { value: '4', label: 'Apr' },
  { value: '5', label: 'May' },
  { value: '6', label: 'Jun' },
  { value: '7', label: 'Jul' },
  { value: '8', label: 'Aug' },
  { value: '9', label: 'Sep' },
  { value: '10', label: 'Oct' },
  { value: '11', label: 'Nov' },
  { value: '12', label: 'Dec' },
];

const EMPTY_FORM = {
  title: '',
  note: '',
  linkType: 'none',
  selectedCompanyIds: [],
  filterState: '',
  filterMonth: '',
  assignedTo: [],
  recurrence: 'none',
};

const REMINDER_SEEN_KEY = 'vista.adminReminders.lastSeenAt';
const DAY_MS = 24 * 60 * 60 * 1000;

const pad2 = number => String(number).padStart(2, '0');
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const formatDateTime = value => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return `${pad2(date.getDate())} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}, ${pad2(
    date.getHours(),
  )}:${pad2(date.getMinutes())}`;
};

const toInputValue = value => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate(),
  )} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
};

const parseDateTimeInput = text => {
  const value = String(text || '').trim();
  if (!value) {
    return null;
  }
  const match = value.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2}))?$/,
  );
  if (match) {
    const date = new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      match[4] != null ? Number(match[4]) : 9,
      match[5] != null ? Number(match[5]) : 0,
      0,
      0,
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const AdminRemindersScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const token = useAppSelector(state => state.auth.token);
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [newThreshold, setNewThreshold] = useState(0);

  const [viewFilter, setViewFilter] = useState('upcoming');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [admins, setAdmins] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [companiesLoaded, setCompaniesLoaded] = useState(false);
  const [companiesLoading, setCompaniesLoading] = useState(false);
  const [companySearch, setCompanySearch] = useState('');

  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [remindAtText, setRemindAtText] = useState('');
  const [saving, setSaving] = useState(false);

  const [statusTarget, setStatusTarget] = useState(null);
  const [extendMode, setExtendMode] = useState(false);
  const [extendText, setExtendText] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  const loadReminders = useCallback(
    async ({ silent } = {}) => {
      if (!token) {
        return;
      }
      if (!silent) {
        setLoading(true);
      }
      try {
        const list = await fetchReminders({ token });
        setReminders(list);
      } catch (error) {
        Toast.show({ type: 'error', text1: 'Failed to load reminders', text2: error.message });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useFocusEffect(
    useCallback(() => {
      loadReminders();
    }, [loadReminders]),
  );

  useEffect(() => {
    if (!token) {
      return;
    }
    fetchReminderAdmins({ token })
      .then(setAdmins)
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(REMINDER_SEEN_KEY)
      .then(raw => {
        if (!active) {
          return;
        }
        const stored = Number(raw);
        const threshold = Number.isFinite(stored) && stored > 0 ? stored : Date.now() - DAY_MS;
        setNewThreshold(threshold);
        AsyncStorage.setItem(REMINDER_SEEN_KEY, String(Date.now())).catch(() => {});
      })
      .catch(() => {
        if (active) {
          setNewThreshold(Date.now() - DAY_MS);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadReminders({ silent: true });
  }, [loadReminders]);

  const loadCompanies = useCallback(async () => {
    if (companiesLoaded || companiesLoading || !token) {
      return;
    }
    setCompaniesLoading(true);
    try {
      const list = await fetchReminderCompanies({ token });
      setCompanies(
        list.map(company => ({
          _id: company._id || company.id,
          companyName: company.companyName || company.name || 'Company',
          stateOfRegistration: company.stateOfRegistration || '',
          registrationDate: company.registrationDate || null,
        })),
      );
      setCompaniesLoaded(true);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Failed to load companies', text2: error.message });
    } finally {
      setCompaniesLoading(false);
    }
  }, [companiesLoaded, companiesLoading, token]);

  const handleSetLinkType = value => {
    setForm(prev => ({ ...prev, linkType: value }));
    if (value !== 'none') {
      loadCompanies();
    }
  };

  const toggleCompany = id => {
    setForm(prev => ({
      ...prev,
      selectedCompanyIds: prev.selectedCompanyIds.includes(id)
        ? prev.selectedCompanyIds.filter(value => value !== id)
        : [...prev.selectedCompanyIds, id],
    }));
  };

  const toggleAssignee = id => {
    setForm(prev => ({
      ...prev,
      assignedTo: prev.assignedTo.includes(id)
        ? prev.assignedTo.filter(value => value !== id)
        : [...prev.assignedTo, id],
    }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setRemindAtText(toInputValue(new Date(Date.now() + 60 * 60 * 1000)));
    setCompanySearch('');
  };

  const openCreate = () => {
    setEditing(null);
    resetForm();
    setModalVisible(true);
  };

  const openEdit = reminder => {
    setEditing(reminder);
    setForm({
      title: reminder.title || '',
      note: reminder.note || '',
      linkType: reminder.linkType || 'none',
      selectedCompanyIds: (reminder.linkedCompanies || []).map(company => company?._id || company),
      filterState: reminder.companyFilter?.state || '',
      filterMonth: reminder.companyFilter?.registrationMonth
        ? String(reminder.companyFilter.registrationMonth)
        : '',
      assignedTo: (reminder.assignedTo || []).map(admin => admin?._id || admin),
      recurrence: reminder.recurrence || 'none',
    });
    setRemindAtText(toInputValue(reminder.remindAt));
    setCompanySearch('');
    if (reminder.linkType && reminder.linkType !== 'none') {
      loadCompanies();
    }
    setModalVisible(true);
  };

  const closeModal = () => {
    if (saving) {
      return;
    }
    setModalVisible(false);
    setEditing(null);
  };

  const handleSubmit = async () => {
    const title = form.title.trim();
    const remindAtDate = parseDateTimeInput(remindAtText);
    if (!title) {
      Toast.show({ type: 'info', text1: 'Title is required' });
      return;
    }
    if (!remindAtDate) {
      Toast.show({
        type: 'info',
        text1: 'Enter a valid date',
        text2: 'Format: YYYY-MM-DD HH:mm',
      });
      return;
    }
    const payload = {
      title,
      note: form.note.trim(),
      remindAt: remindAtDate.toISOString(),
      linkType: form.linkType,
      linkedCompanies: form.linkType === 'specific' ? form.selectedCompanyIds : [],
      companyFilter:
        form.linkType === 'group'
          ? {
              state: form.filterState.trim(),
              registrationMonth: form.filterMonth ? Number(form.filterMonth) : null,
            }
          : undefined,
      assignedTo: form.assignedTo,
      recurrence: form.recurrence,
    };
    try {
      setSaving(true);
      if (editing) {
        await updateReminder({ token, id: editing._id, payload });
        Toast.show({ type: 'success', text1: 'Reminder updated' });
      } else {
        await createReminder({ token, payload });
        Toast.show({ type: 'success', text1: 'Reminder set' });
      }
      setSaving(false);
      setModalVisible(false);
      setEditing(null);
      loadReminders({ silent: true });
    } catch (error) {
      setSaving(false);
      Toast.show({ type: 'error', text1: 'Failed to save reminder', text2: error.message });
    }
  };

  const handleDelete = reminder => {
    Alert.alert('Delete reminder', `Delete "${reminder.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteReminder({ token, id: reminder._id });
            setReminders(prev => prev.filter(item => item._id !== reminder._id));
            Toast.show({ type: 'success', text1: 'Reminder deleted' });
          } catch (error) {
            Toast.show({
              type: 'error',
              text1: 'Failed to delete reminder',
              text2: error.message,
            });
          }
        },
      },
    ]);
  };

  const openStatus = reminder => {
    setStatusTarget(reminder);
    setExtendMode(false);
    setExtendText(toInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000)));
  };

  const closeStatus = () => {
    if (savingStatus) {
      return;
    }
    setStatusTarget(null);
    setExtendMode(false);
  };

  const applyStatus = async (status, remindAtOverride) => {
    if (!statusTarget) {
      return;
    }
    try {
      setSavingStatus(true);
      const payload = { status };
      if (remindAtOverride) {
        payload.remindAt = remindAtOverride;
      }
      await updateReminder({ token, id: statusTarget._id, payload });
      Toast.show({ type: 'success', text1: 'Status updated' });
      setSavingStatus(false);
      setStatusTarget(null);
      setExtendMode(false);
      loadReminders({ silent: true });
    } catch (error) {
      setSavingStatus(false);
      Toast.show({ type: 'error', text1: 'Failed to update status', text2: error.message });
    }
  };

  const handlePickStatus = status => {
    if (status === (statusTarget?.status || 'open')) {
      closeStatus();
      return;
    }
    if (status === 'extended') {
      setExtendMode(true);
      return;
    }
    applyStatus(status);
  };

  const confirmExtend = () => {
    const date = parseDateTimeInput(extendText);
    if (!date) {
      Toast.show({ type: 'info', text1: 'Enter a valid due date', text2: 'Format: YYYY-MM-DD HH:mm' });
      return;
    }
    applyStatus('extended', date.toISOString());
  };

  const filteredCompanies = useMemo(() => {
    const query = companySearch.trim().toLowerCase();
    if (!query) {
      return companies;
    }
    return companies.filter(company => company.companyName?.toLowerCase().includes(query));
  }, [companies, companySearch]);

  const groupPreview = useMemo(() => {
    if (form.linkType !== 'group') {
      return [];
    }
    return companies.filter(company => {
      const stateOk =
        !form.filterState ||
        (company.stateOfRegistration || '').toLowerCase() === form.filterState.toLowerCase();
      const monthOk =
        !form.filterMonth ||
        (company.registrationDate &&
          new Date(company.registrationDate).getMonth() + 1 === Number(form.filterMonth));
      return stateOk && monthOk;
    });
  }, [companies, form.linkType, form.filterState, form.filterMonth]);

  const now = Date.now();
  const upcoming = reminders.filter(
    reminder => new Date(reminder.remindAt).getTime() >= now || !reminder.notified,
  );
  const past = reminders.filter(
    reminder => new Date(reminder.remindAt).getTime() < now && reminder.notified,
  );
  const overdueCount = reminders.filter(
    reminder =>
      !RESOLVED_STATUSES.includes(reminder.status || 'open') &&
      new Date(reminder.remindAt).getTime() < now,
  ).length;

  const visibleReminders = useMemo(() => {
    let list = viewFilter === 'upcoming' ? upcoming : viewFilter === 'past' ? past : reminders;
    if (statusFilter !== 'all') {
      list = list.filter(reminder => (reminder.status || 'open') === statusFilter);
    }
    if (search.trim()) {
      const query = search.trim().toLowerCase();
      list = list.filter(
        reminder =>
          reminder.title?.toLowerCase().includes(query) ||
          reminder.note?.toLowerCase().includes(query),
      );
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewFilter, statusFilter, search, reminders, now]);

  const VIEW_TABS = [
    { key: 'upcoming', label: 'Upcoming', count: upcoming.length },
    { key: 'past', label: 'Past', count: past.length },
    { key: 'all', label: 'All', count: reminders.length },
  ];

  const renderTag = (icon, text, tone) => (
    <View
      key={`${icon}-${text}`}
      style={[
        styles.tag,
        {
          backgroundColor:
            tone === 'accent' ? colors.accentSoft : colors.cardHighlight,
          borderColor: colors.border,
        },
      ]}>
      <Ionicons name={icon} size={12} color={tone === 'accent' ? colors.accent : colors.muted} />
      <Text
        style={[
          styles.tagText,
          { color: tone === 'accent' ? colors.accent : colors.muted },
        ]}
        numberOfLines={1}>
        {text}
      </Text>
    </View>
  );

  const renderReminder = reminder => {
    const status = reminder.status || 'open';
    const meta = statusMeta(status);
    const isResolved = RESOLVED_STATUSES.includes(status);
    const isOverdue =
      !isResolved && new Date(reminder.remindAt).getTime() < Date.now();
    const createdAt = reminder.createdAt ? new Date(reminder.createdAt).getTime() : 0;
    const isNew = newThreshold > 0 && createdAt > newThreshold;
    const assigneeNames = (reminder.assignedTo || [])
      .map(admin => admin?.name)
      .filter(Boolean);
    const isRecurring = reminder.recurrence && reminder.recurrence !== 'none';
    const companyLabel =
      reminder.linkType === 'specific'
        ? `${(reminder.linkedCompanies || []).length} compan${
            (reminder.linkedCompanies || []).length === 1 ? 'y' : 'ies'
          }`
        : reminder.linkType === 'group'
          ? `${(reminder.groupCompanies || []).length} co.`
          : '';

    return (
      <View
        style={[
          styles.card,
          { backgroundColor: colors.cardBackground, borderColor: colors.border },
        ]}>
        <View style={styles.cardTop}>
          <View style={styles.cardTitleWrap}>
            {isNew ? <View style={styles.newDot} /> : null}
            {isOverdue ? <View style={styles.overdueDot} /> : null}
            <Text style={styles.cardTitle} numberOfLines={2}>
              {reminder.title}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => openEdit(reminder)}
            accessibilityRole="button"
            accessibilityLabel="Edit reminder">
            <Ionicons name="create-outline" size={18} color={colors.muted} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => handleDelete(reminder)}
            accessibilityRole="button"
            accessibilityLabel="Delete reminder">
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
          </TouchableOpacity>
        </View>

        {reminder.note ? (
          <Text style={styles.cardNote} numberOfLines={2}>
            {reminder.note}
          </Text>
        ) : null}

        <View style={styles.cardMetaRow}>
          <Ionicons
            name="time-outline"
            size={14}
            color={isOverdue ? colors.danger : colors.muted}
          />
          <Text
            style={[styles.cardDue, { color: isOverdue ? colors.danger : colors.muted }]}>
            {formatDateTime(reminder.remindAt)}
          </Text>
          <TouchableOpacity
            style={[styles.statusBadge, { backgroundColor: meta.bg, borderColor: meta.color }]}
            onPress={() => openStatus(reminder)}
            accessibilityRole="button"
            accessibilityLabel="Change status">
            <View style={[styles.statusDot, { backgroundColor: meta.color }]} />
            <Text style={[styles.statusBadgeText, { color: meta.color }]}>{meta.label}</Text>
            <Ionicons name="chevron-down" size={12} color={meta.color} />
          </TouchableOpacity>
        </View>

        {isRecurring || companyLabel || assigneeNames.length > 0 ? (
          <View style={styles.tagsRow}>
            {isRecurring ? renderTag('repeat-outline', recurrenceLabel(reminder.recurrence), 'accent') : null}
            {companyLabel ? renderTag('business-outline', companyLabel, 'muted') : null}
            {assigneeNames.length > 0
              ? renderTag('people-outline', assigneeNames.join(', '), 'muted')
              : null}
          </View>
        ) : null}
      </View>
    );
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.inputBackground,
      borderColor: colors.border,
      color: colors.text,
    },
  ];

  return (
    <View style={styles.screen}>
      <StatusBar
        barStyle={colors.mode === 'dark' ? 'light-content' : 'dark-content'}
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
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.sheet }]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={21} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Reminders</Text>
          <Text style={styles.headerSubtitle}>
            {reminders.length} total
            {overdueCount > 0 ? ` · ${overdueCount} overdue` : ' · none overdue'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.newButton, { backgroundColor: colors.accent }]}
          onPress={openCreate}
          accessibilityRole="button"
          accessibilityLabel="New reminder">
          <Ionicons name="add" size={18} color={colors.textOnAccent} />
          <Text style={[styles.newButtonText, { color: colors.textOnAccent }]}>New</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.toolbar}>
        <View style={[styles.viewTabs, { backgroundColor: colors.cardHighlight }]}>
          {VIEW_TABS.map(tab => {
            const active = viewFilter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.viewTab, active && { backgroundColor: colors.surface }]}
                onPress={() => setViewFilter(tab.key)}
                accessibilityRole="button">
                <Text
                  style={[
                    styles.viewTabText,
                    { color: active ? colors.text : colors.muted },
                  ]}>
                  {tab.label} ({tab.count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.inputBackground, borderColor: colors.border },
          ]}>
          <Ionicons name="search" size={16} color={colors.muted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search reminders..."
            placeholderTextColor={colors.inputPlaceholder}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={16} color={colors.muted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statusChips}>
          {['all', ...ALL_STATUSES].map(status => {
            const active = statusFilter === status;
            const meta = status === 'all' ? null : statusMeta(status);
            return (
              <TouchableOpacity
                key={status}
                onPress={() => setStatusFilter(status)}
                style={[
                  styles.chip,
                  {
                    borderColor: active ? colors.accent : colors.border,
                    backgroundColor: active ? colors.accentSoft : 'transparent',
                  },
                ]}>
                {meta ? <View style={[styles.chipDot, { backgroundColor: meta.color }]} /> : null}
                <Text
                  style={[styles.chipText, { color: active ? colors.text : colors.muted }]}>
                  {status === 'all' ? 'All statuses' : meta.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={visibleReminders}
          keyExtractor={item => item._id}
          renderItem={({ item }) => renderReminder(item)}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: s(24) + insets.bottom },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="notifications-outline" size={40} color={colors.muted} />
              <Text style={styles.emptyTitle}>No reminders found</Text>
              <Text style={styles.emptyText}>
                {reminders.length === 0
                  ? 'Create your first reminder to get started.'
                  : 'Try adjusting your filters.'}
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                paddingBottom: insets.bottom + s(16),
              },
            ]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editing ? 'Edit Reminder' : 'New Reminder'}
              </Text>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={closeModal}
                accessibilityRole="button"
                accessibilityLabel="Close">
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={inputStyle}
                placeholder="e.g. Follow up with client"
                placeholderTextColor={colors.inputPlaceholder}
                value={form.title}
                onChangeText={value => setForm(prev => ({ ...prev, title: value }))}
              />

              <Text style={styles.label}>Note</Text>
              <TextInput
                style={[...inputStyle, styles.textArea]}
                placeholder="Optional details..."
                placeholderTextColor={colors.inputPlaceholder}
                value={form.note}
                onChangeText={value => setForm(prev => ({ ...prev, note: value }))}
                multiline
              />

              <Text style={styles.label}>Date &amp; Time *</Text>
              <TextInput
                style={inputStyle}
                placeholder="YYYY-MM-DD HH:mm"
                placeholderTextColor={colors.inputPlaceholder}
                value={remindAtText}
                onChangeText={setRemindAtText}
                keyboardType="numbers-and-punctuation"
              />
              <Text style={styles.help}>e.g. 2026-06-20 14:30</Text>

              <Text style={styles.label}>Repeat</Text>
              <View style={styles.optionRow}>
                {RECURRENCE_OPTIONS.map(option => {
                  const active = form.recurrence === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      onPress={() => setForm(prev => ({ ...prev, recurrence: option.value }))}
                      style={[
                        styles.optionPill,
                        {
                          borderColor: active ? colors.accent : colors.border,
                          backgroundColor: active ? colors.accentSoft : 'transparent',
                        },
                      ]}>
                      <Text
                        style={[styles.optionPillText, { color: active ? colors.text : colors.muted }]}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Link Company</Text>
              <View style={styles.optionRow}>
                {LINK_OPTIONS.map(option => {
                  const active = form.linkType === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      onPress={() => handleSetLinkType(option.value)}
                      style={[
                        styles.optionPill,
                        {
                          borderColor: active ? colors.accent : colors.border,
                          backgroundColor: active ? colors.accentSoft : 'transparent',
                        },
                      ]}>
                      <Text
                        style={[styles.optionPillText, { color: active ? colors.text : colors.muted }]}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {form.linkType === 'specific' ? (
                <View style={styles.subSection}>
                  <TextInput
                    style={inputStyle}
                    placeholder="Search companies..."
                    placeholderTextColor={colors.inputPlaceholder}
                    value={companySearch}
                    onChangeText={setCompanySearch}
                  />
                  <ScrollView style={styles.pickList} nestedScrollEnabled>
                    {companiesLoading ? (
                      <Text style={styles.pickHint}>Loading companies...</Text>
                    ) : filteredCompanies.length === 0 ? (
                      <Text style={styles.pickHint}>No companies found.</Text>
                    ) : (
                      filteredCompanies.slice(0, 200).map(company => {
                        const checked = form.selectedCompanyIds.includes(company._id);
                        return (
                          <TouchableOpacity
                            key={company._id}
                            style={styles.pickRow}
                            onPress={() => toggleCompany(company._id)}>
                            <Ionicons
                              name={checked ? 'checkbox' : 'square-outline'}
                              size={18}
                              color={checked ? colors.accent : colors.muted}
                            />
                            <Text style={styles.pickText} numberOfLines={1}>
                              {company.companyName}
                            </Text>
                            {company.stateOfRegistration ? (
                              <Text style={styles.pickMeta} numberOfLines={1}>
                                {company.stateOfRegistration}
                              </Text>
                            ) : null}
                          </TouchableOpacity>
                        );
                      })
                    )}
                  </ScrollView>
                  {form.selectedCompanyIds.length > 0 ? (
                    <Text style={styles.selectedHint}>
                      {form.selectedCompanyIds.length} selected
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {form.linkType === 'group' ? (
                <View style={styles.subSection}>
                  <Text style={styles.label}>State</Text>
                  <TextInput
                    style={inputStyle}
                    placeholder="Any state"
                    placeholderTextColor={colors.inputPlaceholder}
                    value={form.filterState}
                    onChangeText={value => setForm(prev => ({ ...prev, filterState: value }))}
                  />
                  <Text style={styles.label}>Registration month</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.monthRow}>
                    <TouchableOpacity
                      onPress={() => setForm(prev => ({ ...prev, filterMonth: '' }))}
                      style={[
                        styles.monthChip,
                        {
                          borderColor: !form.filterMonth ? colors.accent : colors.border,
                          backgroundColor: !form.filterMonth ? colors.accentSoft : 'transparent',
                        },
                      ]}>
                      <Text
                        style={[
                          styles.monthChipText,
                          { color: !form.filterMonth ? colors.text : colors.muted },
                        ]}>
                        Any
                      </Text>
                    </TouchableOpacity>
                    {MONTH_OPTIONS.map(month => {
                      const active = form.filterMonth === month.value;
                      return (
                        <TouchableOpacity
                          key={month.value}
                          onPress={() =>
                            setForm(prev => ({ ...prev, filterMonth: month.value }))
                          }
                          style={[
                            styles.monthChip,
                            {
                              borderColor: active ? colors.accent : colors.border,
                              backgroundColor: active ? colors.accentSoft : 'transparent',
                            },
                          ]}>
                          <Text
                            style={[
                              styles.monthChipText,
                              { color: active ? colors.text : colors.muted },
                            ]}>
                            {month.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                  <Text style={styles.help}>
                    Matches {groupPreview.length} compan
                    {groupPreview.length === 1 ? 'y' : 'ies'} right now.
                  </Text>
                </View>
              ) : null}

              <Text style={styles.label}>Assign To</Text>
              <View style={styles.pickListStatic}>
                {admins.length === 0 ? (
                  <Text style={styles.pickHint}>Loading admins...</Text>
                ) : (
                  admins.map(admin => {
                    const id = admin._id || admin.id;
                    const checked = form.assignedTo.includes(id);
                    return (
                      <TouchableOpacity
                        key={id}
                        style={styles.pickRow}
                        onPress={() => toggleAssignee(id)}>
                        <Ionicons
                          name={checked ? 'checkbox' : 'square-outline'}
                          size={18}
                          color={checked ? colors.accent : colors.muted}
                        />
                        <Text style={styles.pickText} numberOfLines={1}>
                          {admin.name || admin.email || 'Admin'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
              <Text style={styles.help}>Defaults to you if nobody is selected.</Text>

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.cancelButton, { borderColor: colors.border }]}
                  onPress={closeModal}
                  disabled={saving}>
                  <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveButton, { backgroundColor: colors.accent, opacity: saving ? 0.6 : 1 }]}
                  onPress={handleSubmit}
                  disabled={saving}>
                  {saving ? (
                    <ActivityIndicator size="small" color={colors.textOnAccent} />
                  ) : (
                    <Ionicons
                      name={editing ? 'save-outline' : 'add'}
                      size={18}
                      color={colors.textOnAccent}
                    />
                  )}
                  <Text style={[styles.saveButtonText, { color: colors.textOnAccent }]}>
                    {saving ? 'Saving...' : editing ? 'Save Changes' : 'Set Reminder'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={!!statusTarget}
        transparent
        animationType="fade"
        onRequestClose={closeStatus}>
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.statusCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text style={styles.modalTitle}>Update status</Text>
            <Text style={styles.statusSubtitle} numberOfLines={1}>
              {statusTarget?.title}
            </Text>

            {!extendMode ? (
              <ScrollView style={styles.statusList} showsVerticalScrollIndicator={false}>
                {PICKABLE_STATUSES.map(status => {
                  const meta = statusMeta(status);
                  const active = (statusTarget?.status || 'open') === status;
                  return (
                    <TouchableOpacity
                      key={status}
                      style={[styles.statusOption, active && { backgroundColor: colors.accentSoft }]}
                      onPress={() => handlePickStatus(status)}
                      disabled={savingStatus}>
                      <View style={[styles.statusDot, { backgroundColor: meta.color }]} />
                      <Text style={[styles.statusOptionText, { color: colors.text }]}>
                        {meta.label}
                      </Text>
                      {active ? (
                        <Ionicons name="checkmark" size={16} color={colors.accent} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : (
              <View>
                <Text style={styles.label}>New due date for extension</Text>
                <TextInput
                  style={inputStyle}
                  placeholder="YYYY-MM-DD HH:mm"
                  placeholderTextColor={colors.inputPlaceholder}
                  value={extendText}
                  onChangeText={setExtendText}
                  keyboardType="numbers-and-punctuation"
                />
                <View style={styles.formActions}>
                  <TouchableOpacity
                    style={[styles.cancelButton, { borderColor: colors.border }]}
                    onPress={() => setExtendMode(false)}
                    disabled={savingStatus}>
                    <Text style={[styles.cancelButtonText, { color: colors.text }]}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.saveButton,
                      { backgroundColor: colors.accent, opacity: savingStatus ? 0.6 : 1 },
                    ]}
                    onPress={confirmExtend}
                    disabled={savingStatus}>
                    {savingStatus ? (
                      <ActivityIndicator size="small" color={colors.textOnAccent} />
                    ) : null}
                    <Text style={[styles.saveButtonText, { color: colors.textOnAccent }]}>
                      {savingStatus ? 'Saving...' : 'Confirm'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <TouchableOpacity style={styles.closeStatusBtn} onPress={closeStatus}>
              <Text style={[styles.closeStatusText, { color: colors.muted }]}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default AdminRemindersScreen;

const makeStyles = colors =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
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
    headerTitle: { fontSize: font.xl, fontWeight: '800', color: colors.text },
    headerSubtitle: { fontSize: font.xs, marginTop: s(2), color: colors.muted },
    newButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(4),
      paddingHorizontal: s(12),
      paddingVertical: s(8),
      borderRadius: s(10),
      marginLeft: s(8),
    },
    newButtonText: { fontSize: font.sm, fontWeight: '700' },
    toolbar: { paddingHorizontal: s(16), paddingTop: s(12), gap: s(10) },
    viewTabs: { flexDirection: 'row', padding: s(4), borderRadius: s(12) },
    viewTab: { flex: 1, paddingVertical: s(8), alignItems: 'center', borderRadius: s(9) },
    viewTabText: { fontSize: font.xs, fontWeight: '700' },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(8),
      paddingHorizontal: s(12),
      borderWidth: 1,
      borderRadius: s(10),
      height: s(42),
    },
    searchInput: { flex: 1, fontSize: font.sm, padding: 0 },
    statusChips: { gap: s(8), paddingVertical: s(2) },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(5),
      paddingHorizontal: s(10),
      paddingVertical: s(6),
      borderRadius: s(20),
      borderWidth: 1,
    },
    chipDot: { width: s(7), height: s(7), borderRadius: s(4) },
    chipText: { fontSize: font.xs, fontWeight: '600' },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    listContent: { paddingHorizontal: s(16), paddingTop: s(12), gap: s(10) },
    card: { borderWidth: 0.6, borderRadius: s(14), padding: s(14) },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start' },
    cardTitleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: s(6) },
    overdueDot: {
      width: s(8),
      height: s(8),
      borderRadius: s(4),
      backgroundColor: colors.danger,
    },
    newDot: {
      width: s(8),
      height: s(8),
      borderRadius: s(4),
      backgroundColor: '#3b82f6',
    },
    cardTitle: { flex: 1, fontSize: font.base, fontWeight: '700', color: colors.text },
    iconBtn: { padding: s(4), marginLeft: s(2) },
    cardNote: { fontSize: font.xs, color: colors.muted, marginTop: s(6) },
    cardMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(6),
      marginTop: s(10),
      flexWrap: 'wrap',
    },
    cardDue: { fontSize: font.xs, fontWeight: '600' },
    statusBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(4),
      paddingHorizontal: s(8),
      paddingVertical: s(4),
      borderRadius: s(20),
      borderWidth: 1,
      marginLeft: 'auto',
    },
    statusDot: { width: s(7), height: s(7), borderRadius: s(4) },
    statusBadgeText: { fontSize: font.xs, fontWeight: '700' },
    tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: s(6), marginTop: s(10) },
    tag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(4),
      paddingHorizontal: s(8),
      paddingVertical: s(4),
      borderRadius: s(8),
      borderWidth: 0.6,
      maxWidth: '100%',
    },
    tagText: { fontSize: font.xs, fontWeight: '600', maxWidth: s(160) },
    empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: s(60), gap: s(8) },
    emptyTitle: { fontSize: font.base, fontWeight: '700', color: colors.text },
    emptyText: { fontSize: font.xs, color: colors.muted, textAlign: 'center' },
    modalOverlay: {
      flex: 1,
      backgroundColor: colors.backdrop,
      justifyContent: 'flex-end',
    },
    modalCard: {
      maxHeight: '92%',
      borderTopLeftRadius: s(20),
      borderTopRightRadius: s(20),
      borderWidth: 1,
      paddingHorizontal: s(16),
      paddingTop: s(16),
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: s(8),
    },
    modalTitle: { fontSize: font.lg, fontWeight: '800', color: colors.text },
    formContent: { paddingBottom: s(12) },
    label: {
      fontSize: font.xs,
      fontWeight: '700',
      color: colors.muted,
      textTransform: 'uppercase',
      letterSpacing: 0.4,
      marginTop: s(14),
      marginBottom: s(6),
    },
    input: {
      borderWidth: 1,
      borderRadius: s(10),
      paddingHorizontal: s(12),
      paddingVertical: s(10),
      fontSize: font.sm,
    },
    textArea: { minHeight: s(70), textAlignVertical: 'top' },
    help: { fontSize: font.xs, color: colors.muted, marginTop: s(4) },
    optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: s(8) },
    optionPill: {
      paddingHorizontal: s(12),
      paddingVertical: s(7),
      borderRadius: s(20),
      borderWidth: 1,
    },
    optionPillText: { fontSize: font.xs, fontWeight: '600' },
    subSection: { marginTop: s(4) },
    pickList: {
      maxHeight: s(180),
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: s(10),
      marginTop: s(8),
    },
    pickListStatic: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: s(10),
    },
    pickRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(8),
      paddingHorizontal: s(12),
      paddingVertical: s(10),
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    pickText: { flex: 1, fontSize: font.sm, color: colors.text },
    pickMeta: { fontSize: font.xs, color: colors.muted, maxWidth: s(90) },
    pickHint: { fontSize: font.xs, color: colors.muted, padding: s(12) },
    selectedHint: { fontSize: font.xs, color: colors.accent, fontWeight: '700', marginTop: s(6) },
    monthRow: { gap: s(6) },
    monthChip: {
      paddingHorizontal: s(10),
      paddingVertical: s(6),
      borderRadius: s(16),
      borderWidth: 1,
    },
    monthChipText: { fontSize: font.xs, fontWeight: '600' },
    formActions: { flexDirection: 'row', gap: s(10), marginTop: s(20) },
    cancelButton: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: s(12),
      borderRadius: s(10),
      borderWidth: 1,
    },
    cancelButtonText: { fontSize: font.sm, fontWeight: '700' },
    saveButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: s(6),
      paddingVertical: s(12),
      borderRadius: s(10),
    },
    saveButtonText: { fontSize: font.sm, fontWeight: '700' },
    statusCard: {
      marginHorizontal: s(16),
      marginBottom: s(24),
      borderRadius: s(16),
      borderWidth: 1,
      padding: s(16),
      maxHeight: '80%',
    },
    statusSubtitle: { fontSize: font.xs, color: colors.muted, marginTop: s(2), marginBottom: s(10) },
    statusList: { maxHeight: s(300) },
    statusOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(10),
      paddingHorizontal: s(12),
      paddingVertical: s(12),
      borderRadius: s(10),
    },
    statusOptionText: { flex: 1, fontSize: font.sm, fontWeight: '600' },
    closeStatusBtn: { alignItems: 'center', paddingVertical: s(12), marginTop: s(6) },
    closeStatusText: { fontSize: font.sm, fontWeight: '700' },
  });
