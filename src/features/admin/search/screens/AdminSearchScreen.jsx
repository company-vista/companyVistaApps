import { font } from '../../../../theme/typography';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppSelector } from '../../../../store/hooks';
import { useThemeColors, useResolvedThemeMode } from '../../../../theme/colors';
import { s } from '../../../../theme/responsive';
import { searchAdminWorkspace } from '../api/adminSearchApi';

const SHORTCUTS = [
  { key: 'add-expenses', label: 'Add Expenses', icon: 'wallet-outline', screen: 'AdminAddExpense' },
  { key: 'blogs', label: 'Blogs', icon: 'newspaper-outline', screen: 'AdminBlogs' },
  { key: 'change-requests', label: 'Change Requests', icon: 'document-text-outline', screen: 'AdminChangeRequests' },
  { key: 'clients', label: 'Clients', icon: 'people-outline', screen: 'AdminClients' },
  { key: 'compliance', label: 'Compliance', icon: 'shield-checkmark-outline', screen: 'AdminCompliance' },
  { key: 'create-invoice', label: 'Create Invoice', icon: 'add-circle-outline', screen: 'AdminCreateInvoice' },
  { key: 'crm', label: 'CRM', icon: 'people-circle-outline', screen: 'AdminCRM' },
  // { key: 'estimates', label: 'Estimates', icon: 'receipt-outline', screen: 'AdminInvoices', params: { invoiceKind: 'estimate' } },
  { key: 'documents', label: 'Documents', icon: 'folder-open-outline', screen: 'AdminDocuments' },
  { key: 'invoices', label: 'Invoices', icon: 'document-text-outline', screen: 'AdminInvoices', params: { invoiceKind: 'all' } },
  {key : 'itin-apps', label: 'ITIN Apps', icon: 'card-outline', screen: 'AdminItin'},
  { key: 'notifications', label: 'Notifications', icon: 'notifications-outline', screen: 'AdminNotifications' },
  { key: 'payment-records', label: 'Payment Records', icon: 'card-outline', screen: 'AdminTransactions' },
  { key: 'recent-activity', label: 'Recent Activity', icon: 'time-outline', screen: 'AdminRecentActivity' },
  { key: 'reminders', label: 'Reminders', icon: 'alarm-outline', screen: 'AdminReminders' },
  { key: 'services', label: 'Services & Requests', icon: 'briefcase-outline', screen: 'AdminServiceRequests' },
  { key: 'vista-leads', label: 'Vista Leads', icon: 'briefcase-outline', screen: 'CompanyVistaLeads' },
];

const getCompanyName = item =>
  item.company?.companyName ||
  item.company?.name ||
  item.companyInfo?.name ||
  item.companyName ||
  '';

const getResultTitle = (category, item) => {
  switch (category) {
    case 'clients':
      return (
        item.name ||
        `${item.firstName || ''} ${item.lastName || ''}`.trim() ||
        item.email ||
        'Client'
      );
    case 'companies':
      return item.companyName || item.alternateCompanyName || 'Company';
    case 'invoices':
      return item.invoiceNumber
        ? `Invoice ${item.invoiceNumber}`
        : item.title || 'Invoice';
    case 'payments':
      return (
        item.referenceId ||
        item.transactionId ||
        item.description ||
        'Payment'
      );
    case 'expenses':
      return item.title || item.description || item.name || 'Expense';
    case 'leads':
      return item.name || item.email || 'Vista Lead';
    case 'documents':
      return (
        item.originalFileName ||
        item.fileName ||
        item.title ||
        'Document'
      );
    case 'messages':
      return (
        item.client?.name ||
        item.user?.name ||
        item.name ||
        item.email ||
        'Conversation'
      );
    default:
      return 'Result';
  }
};

const getResultSubtitle = (category, item) => {
  switch (category) {
    case 'clients':
      return [item.email, item.phoneNumber, item.role].filter(Boolean).join(' · ');
    case 'companies':
      return [
        item.companyType,
        item.stateOfRegistration,
        item.countryOfIncorporation,
        item.registrationStatus,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'invoices':
      return [
        getCompanyName(item),
        item.paymentStatus || item.status,
        item.total || item.totalAmount || item.amount,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'payments':
      return [
        getCompanyName(item),
        item.type,
        item.amount ? `${item.currency || 'INR'} ${item.amount}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
    case 'expenses':
      return [
        item.expenseHead?.name || item.expenseHead?.title,
        item.vendor || item.payee,
        item.amount,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'leads':
      return [item.email, item.phone, item.company_name || item.companyName]
        .filter(Boolean)
        .join(' · ');
    case 'documents':
      return [
        item.company?.companyName || item.companyName,
        item.documentType || item.type || item.category,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'messages': {
      const lastMessage = Array.isArray(item.messages)
        ? item.messages[item.messages.length - 1]
        : null;
      return (
        lastMessage?.text ||
        lastMessage?.message ||
        item.lastMessage ||
        item.subject ||
        item.email ||
        ''
      );
    }
    default:
      return '';
  }
};

const getResultIcon = category => {
  switch (category) {
    case 'clients':
      return 'person-outline';
    case 'companies':
      return 'business-outline';
    case 'invoices':
      return 'document-text-outline';
    case 'payments':
      return 'card-outline';
    case 'expenses':
      return 'wallet-outline';
    case 'leads':
      return 'people-outline';
    case 'documents':
      return 'folder-open-outline';
    case 'messages':
      return 'chatbubble-outline';
    default:
      return 'search-outline';
  }
};

const getResultKey = (item, index) =>
  String(item._id || item.id || item.invoiceNumber || `result-${index}`);

const AdminSearchScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const isDark = useResolvedThemeMode() === 'dark';
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const token = useAppSelector(state => state.auth.token);
  const [query, setQuery] = useState('');
  const [resultGroups, setResultGroups] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const trimmedQuery = query.trim();
    const currentRequestId = ++requestId.current;
    if (trimmedQuery.length < 2) {
      setResultGroups([]);
      setErrors([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const timeout = setTimeout(async () => {
      try {
        const result = await searchAdminWorkspace({
          token,
          query: trimmedQuery,
        });
        if (requestId.current === currentRequestId) {
          setResultGroups(result.results);
          setErrors(result.errors);
        }
      } catch (error) {
        if (requestId.current === currentRequestId) {
          setResultGroups([]);
          setErrors([
            {
              key: 'search',
              label: 'Search',
              message:
                error instanceof Error ? error.message : 'Search failed.',
            },
          ]);
        }
      } finally {
        if (requestId.current === currentRequestId) {
          setLoading(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timeout);
      if (requestId.current === currentRequestId) {
        requestId.current += 1;
      }
    };
  }, [query, token]);

  const openShortcut = shortcut =>
    navigation.navigate(shortcut.screen, shortcut.params);

  const openResult = (resultCategory, item) => {
    switch (resultCategory) {
      case 'clients':
        navigation.navigate('AdminClientDetails', {
          clientId: item._id || item.id,
        });
        break;
      case 'companies':
        navigation.navigate('AdminCompanyDetails', {
          companyId: item._id || item.id,
          company: item,
        });
        break;
      case 'invoices':
        navigation.navigate('AdminInvoices');
        break;
      case 'payments':
        navigation.navigate('AdminTransactions');
        break;
      case 'expenses':
        navigation.navigate('AdminExpenses');
        break;
      case 'leads':
        navigation.navigate('CompanyVistaLeads');
        break;
      case 'documents':
        navigation.navigate('AdminDocuments');
        break;
      case 'messages':
        navigation.navigate('AdminChatList');
        break;
    }
  };

  const flatResults = resultGroups.flatMap(group =>
    group.items.map((item, index) => ({
      item,
      category: group.key,
      categoryLabel: group.label,
      key: `${group.key}-${getResultKey(item, index)}`,
    })),
  );

  const renderResult = ({ item: result }) => (
    <Pressable
      style={styles.resultCard}
      onPress={() => openResult(result.category, result.item)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${result.categoryLabel}: ${getResultTitle(
        result.category,
        result.item,
      )}`}>
      <View style={styles.resultIcon}>
        <Ionicons
          name={getResultIcon(result.category)}
          size={19}
          color={colors.accent}
        />
      </View>
      <View style={styles.resultCopy}>
        <Text style={styles.resultCategory}>{result.categoryLabel}</Text>
        <Text style={styles.resultTitle} numberOfLines={1}>
          {getResultTitle(result.category, result.item)}
        </Text>
        {getResultSubtitle(result.category, result.item) ? (
          <Text style={styles.resultSubtitle} numberOfLines={2}>
            {getResultSubtitle(result.category, result.item)}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
    </Pressable>
  );

  const emptyMessage =
    query.trim().length < 2
      ? 'Search clients, companies, invoices, payments and more.'
      : loading
        ? 'Searching workspace...'
        : errors.length === resultGroups.length && errors.length > 0
          ? 'Search could not be completed. Check the errors above and try again.'
          : 'No matching results found.';

  return (
    <View style={styles.screen}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      <View style={[styles.header, { paddingTop: Math.max(insets.top, s(12)) }]}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backButton}>
          <Ionicons name="arrow-back" size={21} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Search</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={20} color={colors.subtle} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search everything..."
          placeholderTextColor={colors.inputPlaceholder}
          style={styles.searchInput}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search admin workspace"
        />
        {query ? (
          <Pressable
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={19} color={colors.subtle} />
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={loading ? [] : flatResults}
        keyExtractor={item => item.key}
        renderItem={renderResult}
        ListHeaderComponent={
          <View>
            <Text style={styles.sectionTitle}>Quick access</Text>
            {SHORTCUTS.map(shortcut => (
              <Pressable
                key={shortcut.key}
                style={styles.shortcutRow}
                onPress={() => openShortcut(shortcut)}
                accessibilityRole="button"
                accessibilityLabel={shortcut.label}>
                <View style={styles.shortcutIcon}>
                  <Ionicons name={shortcut.icon} size={19} color={colors.accent} />
                </View>
                <Text style={styles.shortcutLabel}>{shortcut.label}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
              </Pressable>
            ))}
            {errors.length > 0 ? (
              <View style={styles.errorBanner}>
                <Ionicons
                  name="warning-outline"
                  size={17}
                  color={isDark ? colors.palette.hex_fcd34d : colors.palette.hex_b45309}
                />
                <Text
                  style={[
                    styles.errorText,
                    {
                      color: isDark
                        ? colors.palette.hex_fcd34d
                        : colors.palette.hex_92400e,
                    },
                  ]}
                  numberOfLines={3}>
                  {errors
                    .map(error => `${error.label}: ${error.message}`)
                    .join('\n')}
                </Text>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            {loading ? (
              <ActivityIndicator size="large" color={colors.accent} />
            ) : (
              <Ionicons
                name={query.trim().length < 2 ? 'search-outline' : 'search'}
                size={32}
                color={colors.subtle}
              />
            )}
            <Text style={styles.emptyText}>{emptyMessage}</Text>
          </View>
        }
        contentContainerStyle={[
          styles.results,
          { paddingBottom: s(24) + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

export default AdminSearchScreen;

const makeStyles = colors => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    minHeight: s(58),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: s(16),
    paddingBottom: s(10),
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: s(38),
    height: s(38),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: s(10),
    backgroundColor: colors.sheet,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    color: colors.text,
    fontSize: font.lg,
    fontWeight: '800',
  },
  headerSpacer: { width: s(38) },
  searchBox: {
    minHeight: s(46),
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(9),
    marginHorizontal: s(16),
    marginTop: s(14),
    paddingHorizontal: s(12),
    borderRadius: s(11),
    borderWidth: 0.4,
    borderColor: colors.inputBorder,
    backgroundColor: colors.inputBackground,
  },
  searchInput: {
    flex: 1,
    minHeight: s(44),
    color: colors.inputText,
    backgroundColor: colors.inputBackground,
    fontSize: font.sm,
  },
  results: { paddingHorizontal: s(16), paddingBottom: s(20) },
  sectionTitle: {
    color: colors.muted,
    fontSize: font.xs,
    fontWeight: '700',
    marginTop: s(16),
    marginBottom: s(8),
  },
  shortcutRow: {
    minHeight: s(54),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: s(10),
    marginBottom: s(7),
    borderRadius: s(11),
    borderWidth: 0.4,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  shortcutIcon: {
    width: s(34),
    height: s(34),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: s(10),
    borderRadius: s(10),
    backgroundColor: colors.accentSoft,
  },
  shortcutLabel: {
    flex: 1,
    color: colors.text,
    fontSize: font.sm,
    fontWeight: '600',
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: s(68),
    padding: s(11),
    marginBottom: s(8),
    borderRadius: s(12),
    borderWidth: 0.4,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  resultIcon: {
    width: s(38),
    height: s(38),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: s(10),
    borderRadius: s(11),
    backgroundColor: colors.accentSoft,
  },
  resultCopy: { flex: 1, marginRight: s(8) },
  resultCategory: {
    color: colors.accent,
    fontSize: font.tiny,
    fontWeight: '700',
    marginBottom: s(2),
  },
  resultTitle: { color: colors.text, fontSize: font.sm, fontWeight: '700' },
  resultSubtitle: { color: colors.muted, fontSize: font.xs, marginTop: s(3) },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: s(8),
    padding: s(10),
    marginHorizontal: s(16),
    marginBottom: s(8),
    borderRadius: s(9),
    backgroundColor: colors.alertBackground,
  },
  errorText: { flex: 1, color: colors.danger, fontSize: font.tiny },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: s(28),
  },
  emptyText: {
    color: colors.muted,
    fontSize: font.sm,
    textAlign: 'center',
    marginTop: s(10),
  },
});
