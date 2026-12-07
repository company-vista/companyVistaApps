import { font } from '../../../../theme/typography';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppSelector } from '../../../../store/hooks';
import { useThemeColors, useResolvedThemeMode } from '../../../../theme/colors';
import {
  deleteAdminExpense,
  fetchAdminExpenses,
  fetchExpenseHeads,
} from '../api/expensesApi';

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'reimbursed', label: 'Reimbursed' },
];

const getStatusColors = (status, colors, isDark) => {
  switch (status) {
    case 'approved':
      return isDark
        ? { backgroundColor: colors.palette.rgba_34_197_94_0_2, color: colors.palette.hex_4ade80 }
        : { backgroundColor: colors.palette.hex_dcfce7, color: colors.palette.hex_166534 };
    case 'rejected':
      return isDark
        ? { backgroundColor: colors.palette.rgba_220_38_38_0_25, color: colors.palette.hex_fca5a5 }
        : { backgroundColor: colors.palette.hex_fee2e2, color: colors.palette.hex_b91c1c };
    case 'reimbursed':
      return isDark
        ? { backgroundColor: colors.palette.rgba_59_130_246_0_2, color: colors.palette.hex_93c5fd }
        : { backgroundColor: colors.palette.hex_dbeafe, color: colors.palette.hex_1d4ed8 };
    case 'pending':
    default:
      return isDark
        ? { backgroundColor: colors.palette.rgba_234_179_8_0_2, color: colors.palette.hex_fbbf24 }
        : { backgroundColor: colors.palette.hex_fef3c7, color: colors.palette.hex_b45309 };
  }
};

const formatCurrency = (amount, currency) => {
  const code = String(currency || 'USD').toUpperCase();
  const safeAmount = Number(amount) || 0;
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch (error) {
    return `${code} ${safeAmount.toFixed(2)}`;
  }
};

const formatDate = value => {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const normalizeLabel = value =>
  String(value || 'N/A')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, character => character.toUpperCase());

const AdminExpenseListScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const isDark = useResolvedThemeMode() === 'dark';
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const token = useAppSelector(state => state.auth.token);
  const [expenses, setExpenses] = useState([]);
  const [expenseHeads, setExpenseHeads] = useState([]);
  const [filters, setFilters] = useState({
    status: '',
    expenseHeadId: '',
    startDate: '',
    endDate: '',
  });
  const [search, setSearch] = useState('');
  const [headSearch, setHeadSearch] = useState('');
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const loadExpenses = useCallback(
    async ({ refresh = false } = {}) => {
      if (refresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const [expenseResult, headsResult] = await Promise.allSettled([
          fetchAdminExpenses({ token, filters }),
          fetchExpenseHeads(token),
        ]);
        if (expenseResult.status === 'rejected') throw expenseResult.reason;
        setExpenses(expenseResult.value);
        if (headsResult.status === 'fulfilled') {
          setExpenseHeads(headsResult.value);
        } else {
          setError(`Unable to load expense heads: ${headsResult.reason.message}`);
        }
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters, token],
  );

  useFocusEffect(
    useCallback(() => {
      loadExpenses();
    }, [loadExpenses]),
  );

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return expenses;
    return expenses.filter(expense =>
      [
        expense.expenseHeadId?.name,
        expense.clientId?.name,
        expense.currency,
        expense.paymentMethod,
        expense.serviceType,
        expense.notes,
        expense.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }, [expenses, search]);

  const amountTotals = useMemo(
    () =>
      expenses.reduce(
        (totals, expense) => {
          const currency = String(expense.currency || 'USD').toUpperCase();
          totals[currency] = (totals[currency] || 0) + (Number(expense.amount) || 0);
          return totals;
        },
        {},
      ),
    [expenses],
  );

  const setFilter = (key, value) =>
    setFilters(previous => ({ ...previous, [key]: value }));

  const confirmDelete = expense => {
    Alert.alert(
      'Delete expense?',
      `${expense.expenseHeadId?.name || 'This expense'} · ${formatCurrency(expense.amount, expense.currency)}. This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(expense._id);
            try {
              await deleteAdminExpense({ token, id: expense._id });
              await loadExpenses({ refresh: true });
            } catch (deleteError) {
              Alert.alert('Unable to delete expense', deleteError.message);
            } finally {
              setDeletingId('');
            }
          },
        },
      ],
    );
  };

  const renderExpense = ({ item }) => {
    const status = String(item.status || 'pending').toLowerCase();
    const badge = getStatusColors(status, colors, isDark);
    return (
      <View style={styles.expenseCard}>
        <View style={styles.cardHeader}>
          <View style={styles.expenseIcon}>
            <Ionicons name="receipt-outline" size={18} color={colors.accent} />
          </View>
          <View style={styles.expenseMain}>
            <Text style={styles.expenseTitle} numberOfLines={1}>
              {item.expenseHeadId?.name || 'Expense'}
            </Text>
            {item.clientId?.name ? (
              <Text style={styles.clientText} numberOfLines={1}>
                Client: {item.clientId.name}
              </Text>
            ) : null}
          </View>
          <View style={[styles.statusBadge, { backgroundColor: badge.backgroundColor }]}>
            <Text style={[styles.statusText, { color: badge.color }]}>
              {normalizeLabel(status)}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />
        <View style={styles.amountRow}>
          <Text style={styles.amountText}>
            {formatCurrency(item.amount, item.currency)}
          </Text>
          <Text style={styles.currencyTag}>{item.currency || 'USD'}</Text>
        </View>
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={13} color={colors.muted} />
            <Text style={styles.metaText}>{formatDate(item.expenseDate)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="card-outline" size={13} color={colors.muted} />
            <Text style={styles.metaText}>{normalizeLabel(item.paymentMethod)}</Text>
          </View>
        </View>
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="briefcase-outline" size={13} color={colors.muted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {normalizeLabel(item.serviceType)}
            </Text>
          </View>
          {item.country ? (
            <Text style={styles.countryText}>{item.country}</Text>
          ) : null}
        </View>
        {item.notes ? (
          <Text style={styles.notesText} numberOfLines={2}>{item.notes}</Text>
        ) : null}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() =>
              navigation.navigate('AdminEditExpense', { expenseId: item._id })
            }
            accessibilityRole="button"
            accessibilityLabel="Edit expense">
            <Ionicons name="create-outline" size={16} color={colors.accent} />
            <Text style={styles.editButtonText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => confirmDelete(item)}
            disabled={deletingId === item._id}
            accessibilityRole="button"
            accessibilityLabel="Delete expense">
            {deletingId === item._id ? (
              <ActivityIndicator size="small" color={colors.danger} />
            ) : (
              <>
                <Ionicons name="trash-outline" size={15} color={colors.danger} />
                <Text style={styles.deleteButtonText}>Delete</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 8 }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={21} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Expenses</Text>
          <Text style={styles.headerSubtitle}>Manage admin expenses</Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('AdminAddExpense')}
          accessibilityRole="button"
          accessibilityLabel="Add expense">
          <Ionicons name="add" size={23} color={colors.buttonText} />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Showing</Text>
          <Text style={styles.summaryValue}>{filteredExpenses.length}</Text>
          <Text style={styles.summaryHint}>expenses</Text>
        </View>
        {Object.entries(amountTotals).slice(0, 2).map(([currency, amount]) => (
          <View key={currency} style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>{currency} total</Text>
            <Text style={styles.summaryMoney} numberOfLines={1}>
              {formatCurrency(amount, currency)}
            </Text>
            <Text style={styles.summaryHint}>loaded expenses</Text>
          </View>
        ))}
      </View>

      <View style={styles.toolbar}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={colors.subtle} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search expenses..."
            placeholderTextColor={colors.inputPlaceholder}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={17} color={colors.subtle} />
            </TouchableOpacity>
          ) : null}
        </View>
        <TouchableOpacity
          style={[styles.filterButton, filtersVisible && styles.filterButtonActive]}
          onPress={() => setFiltersVisible(visible => !visible)}
          accessibilityRole="button"
          accessibilityLabel="Toggle expense filters">
            <Ionicons name="options-outline" size={19} color={filtersVisible ? colors.buttonText : colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.headsButton}
          onPress={() => navigation.navigate('AdminExpenseHeads')}
          accessibilityRole="button"
          accessibilityLabel="Manage expense heads">
          <Ionicons name="list-outline" size={18} color={colors.text} />
        </TouchableOpacity>
      </View>

      {filtersVisible ? (
        <View style={styles.filtersPanel}>
          <Text style={styles.filterLabel}>Status</Text>
          <View style={styles.chipRow}>
            {STATUSES.map(option => (
              <TouchableOpacity
                key={option.value || 'all'}
                style={[
                  styles.filterChip,
                  filters.status === option.value && styles.filterChipActive,
                ]}
                onPress={() => setFilter('status', option.value)}>
                <Text
                  style={[
                    styles.filterChipText,
                    filters.status === option.value && styles.filterChipTextActive,
                  ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.filterLabel}>Expense head</Text>
          <TextInput
            style={styles.dateInput}
            value={headSearch}
            onChangeText={setHeadSearch}
            placeholder="Search expense head..."
            placeholderTextColor={colors.inputPlaceholder}
          />
          {headSearch.trim() ? (
            <View style={styles.headFilterResults}>
              {expenseHeads
                .filter(head =>
                  String(head.name || '')
                    .toLowerCase()
                    .includes(headSearch.trim().toLowerCase()),
                )
                .slice(0, 5)
                .map(head => (
                  <TouchableOpacity
                    key={head._id}
                    style={styles.headFilterOption}
                    onPress={() => {
                      setFilter('expenseHeadId', head._id);
                      setHeadSearch(head.name || '');
                    }}>
                    <Text style={styles.headFilterText}>{head.name}</Text>
                    {filters.expenseHeadId === head._id ? (
                      <Ionicons name="checkmark" size={16} color={colors.accent} />
                    ) : null}
                  </TouchableOpacity>
                ))}
            </View>
          ) : filters.expenseHeadId ? (
            <TouchableOpacity
              style={styles.clearHeadButton}
              onPress={() => {
                setFilter('expenseHeadId', '');
                setHeadSearch('');
              }}>
              <Text style={styles.clearHeadText}>Clear selected expense head</Text>
            </TouchableOpacity>
          ) : null}
          <View style={styles.dateRow}>
            <View style={styles.dateField}>
              <Text style={styles.filterLabel}>From</Text>
              <TextInput
                style={styles.dateInput}
                value={filters.startDate}
                onChangeText={value => setFilter('startDate', value)}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.inputPlaceholder}
              />
            </View>
            <View style={styles.dateField}>
              <Text style={styles.filterLabel}>To</Text>
              <TextInput
                style={styles.dateInput}
                value={filters.endDate}
                onChangeText={value => setFilter('endDate', value)}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.inputPlaceholder}
              />
            </View>
          </View>
          <TouchableOpacity
            style={styles.resetButton}
            onPress={() => {
              setFilters({ status: '', expenseHeadId: '', startDate: '', endDate: '' });
              setHeadSearch('');
            }}>
            <Text style={styles.resetButtonText}>Reset filters</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => loadExpenses()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading && expenses.length === 0 ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.stateText}>Loading expenses...</Text>
        </View>
      ) : (
        <FlatList
          style={styles.expenseList}
          data={filteredExpenses}
          keyExtractor={(item, index) => String(item._id || index)}
          renderItem={renderExpense}
          contentContainerStyle={[
            styles.listContent,
            filteredExpenses.length === 0 && styles.emptyContent,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadExpenses({ refresh: true })}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="receipt-outline" size={28} color={colors.subtle} />
              </View>
              <Text style={styles.emptyTitle}>No expenses found</Text>
              <Text style={styles.emptyMessage}>
                Adjust filters or add your first expense.
              </Text>
              <TouchableOpacity
                style={styles.emptyAction}
                onPress={() => navigation.navigate('AdminAddExpense')}>
                <Ionicons name="add" size={17} color={colors.buttonText} />
                <Text style={styles.emptyActionText}>Add expense</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
};

export default AdminExpenseListScreen;

const makeStyles = colors => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: colors.sheet,
    marginRight: 10,
  },
  headerText: { flex: 1 },
  headerTitle: { color: colors.text, fontSize: font.xl, fontWeight: '800' },
  headerSubtitle: { color: colors.muted, fontSize: font.xs, marginTop: 3 },
  addButton: {
    width: 38,
    height: 38,
    backgroundColor: colors.buttonBackground,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryRow: { flexDirection: 'row', gap: 7, paddingHorizontal: 16, paddingTop: 11 },
  summaryCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.surface,
    borderRadius: 11,
    borderWidth: 0.4,
    borderColor: colors.border,
    padding: 9,
  },
  summaryLabel: { color: colors.muted, fontSize: font.caption, fontWeight: '700' },
  summaryValue: { color: colors.text, fontSize: font.lg, fontWeight: '800', marginTop: 3 },
  summaryMoney: { color: colors.text, fontSize: font.small, fontWeight: '800', marginTop: 5 },
  summaryHint: { color: colors.subtle, fontSize: font.tiny, marginTop: 2 },
  toolbar: {
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
  },
  searchBox: {
    flex: 1,
    minHeight: 48,
    backgroundColor: colors.inputBackground,
    borderColor: colors.inputBorder,
    borderWidth: 0.4,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 7,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: font.small, paddingVertical: 8 },
  filterButton: {
    width: 46,
    height: 48,
    borderRadius: 11,
    borderWidth: 0.4,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
    filterButtonActive: { backgroundColor: colors.buttonBackground, borderColor: colors.buttonBackground },
  headsButton: {
    width: 46,
    height: 48,
    borderRadius: 11,
    borderWidth: 0.4,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filtersPanel: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: colors.surface,
    borderRadius: 13,
    borderWidth: 0.4,
    borderColor: colors.border,
    padding: 11,
  },
  filterLabel: {
    color: colors.muted,
    fontSize: font.caption,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  filterChip: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 0.4,
    borderColor: colors.border,
  },
    filterChipActive: { borderColor: colors.buttonBackground, backgroundColor: colors.buttonBackground },
    filterChipText: { color: colors.muted, fontSize: font.caption },
    filterChipTextActive: { color: colors.buttonText, fontWeight: '700' },
  dateRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  dateField: { flex: 1 },
  dateInput: {
    minHeight: 36,
    borderWidth: 0.4,
    borderColor: colors.inputBorder,
    backgroundColor: colors.inputBackground,
    borderRadius: 8,
    paddingHorizontal: 9,
    color: colors.text,
    fontSize: font.xs,
  },
  headFilterResults: {
    borderWidth: 0.4,
    borderColor: colors.border,
    borderRadius: 8,
    marginTop: 4,
  },
  headFilterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headFilterText: { color: colors.text, fontSize: font.xs },
  clearHeadButton: { alignSelf: 'flex-start', marginTop: 7 },
  clearHeadText: { color: colors.accent, fontSize: font.caption, fontWeight: '700' },
  resetButton: { alignSelf: 'flex-end', paddingVertical: 7 },
  resetButtonText: { color: colors.accent, fontSize: font.xs, fontWeight: '700' },
  expenseList: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 20 },
  emptyContent: { flexGrow: 1 },
  expenseCard: {
    backgroundColor: colors.surface,
    borderWidth: 0.4,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  expenseIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.accentSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  expenseMain: { flex: 1, minWidth: 0 },
  expenseTitle: { color: colors.text, fontSize: font.sm, fontWeight: '800' },
  clientText: { color: colors.muted, fontSize: font.caption, marginTop: 3 },
  statusBadge: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: font.tiny, fontWeight: '800' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 10 },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  amountText: { color: colors.text, fontSize: font.lg, fontWeight: '800' },
  currencyTag: {
    color: colors.accent,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 12,
    fontSize: font.tiny,
    fontWeight: '800',
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 5 },
  metaItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { color: colors.muted, fontSize: font.caption, flexShrink: 1 },
  countryText: { color: colors.muted, fontSize: font.caption },
  notesText: { color: colors.muted, fontSize: font.xs, marginTop: 9 },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 11,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.accentSoft,
  },
  editButtonText: { color: colors.accent, fontSize: font.caption, fontWeight: '700' },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 62,
    justifyContent: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor:
      colors.mode === 'dark'
        ? colors.palette.rgba_220_38_38_0_12
        : colors.alertBackground,
  },
  deleteButtonText: { color: colors.danger, fontSize: font.caption, fontWeight: '700' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28 },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  emptyTitle: { color: colors.text, fontSize: font.md, fontWeight: '700' },
  emptyMessage: { color: colors.muted, fontSize: font.small, textAlign: 'center', marginTop: 6 },
  emptyAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.buttonBackground,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginTop: 16,
  },
  emptyActionText: { color: colors.buttonText, fontSize: font.small, fontWeight: '700' },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  stateText: { color: colors.muted, fontSize: font.sm, marginTop: 10 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 7,
    padding: 10,
    backgroundColor:
      colors.mode === 'dark'
        ? colors.palette.rgba_220_38_38_0_12
        : colors.alertBackground,
    borderRadius: 9,
  },
  errorText: { color: colors.danger, fontSize: font.xs, flex: 1, marginRight: 8 },
  retryText: { color: colors.danger, fontSize: font.xs, fontWeight: '700' },
});
