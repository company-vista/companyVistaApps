import { font } from '../../../../theme/typography';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAppSelector } from '../../../../store/hooks';
import { useThemeColors, useResolvedThemeMode } from '../../../../theme/colors';
import {
  deleteCompany,
  fetchCompanies,
  getCachedCompanies,
  invalidateCompaniesCache,
} from '../api/companyApi';
import { getStakeholderLabels } from '../utils/companyDetails';

const CATEGORY_BY_TAB = {
  All: 'formed',
  Prospects: 'prospect',
  External: 'external',
};

const getStatusStyle = (status, colors, isDark) => {
  const key = String(status || '').toLowerCase().replace(/_/g, ' ');
  const stylesByStatus = {
    active: isDark
      ? { statusColor: colors.palette.hex_34d399, bgColor: colors.palette.rgba_16_185_129_0_15 }
      : { statusColor: colors.palette.hex_059669, bgColor: colors.palette.hex_ecfdf5 },
    pending: isDark
      ? { statusColor: colors.palette.hex_fbbf24, bgColor: colors.palette.rgba_234_179_8_0_15 }
      : { statusColor: colors.palette.hex_d97706, bgColor: colors.palette.hex_fef3c7 },
    inactive: isDark
      ? { statusColor: colors.palette.hex_cbd5e1, bgColor: colors.palette.rgba_148_163_184_0_12 }
      : { statusColor: colors.palette.hex_475569, bgColor: colors.palette.hex_f1f5f9 },
    'in review': isDark
      ? { statusColor: colors.palette.hex_60a5fa, bgColor: colors.palette.rgba_59_130_246_0_15 }
      : { statusColor: colors.palette.hex_2563eb, bgColor: colors.palette.hex_eef2ff },
    rejected: isDark
      ? { statusColor: colors.palette.hex_f87171, bgColor: colors.palette.rgba_239_68_68_0_15 }
      : { statusColor: colors.palette.hex_dc2626, bgColor: colors.palette.hex_fef2f2 },
    completed: isDark
      ? { statusColor: colors.palette.hex_a78bfa, bgColor: colors.palette.rgba_139_92_246_0_15 }
      : { statusColor: colors.palette.hex_7c3aed, bgColor: colors.palette.hex_f5f3ff },
  };
  return stylesByStatus[key] || (isDark
    ? { statusColor: colors.subtle, bgColor: colors.palette.rgba_148_163_184_0_12 }
    : { statusColor: colors.muted, bgColor: colors.palette.hex_f1f5f9 });
};

const CompanyManagementScreen = () => {
  const navigation = useNavigation();
  const token = useAppSelector(state => state.auth.token);
  const colors = useThemeColors();
  const isDark = useResolvedThemeMode() === 'dark';
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [activeTab, setActiveTab] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [companies, setCompanies] = useState(
    () => getCachedCompanies({ category: 'formed' }) || [],
  );
  const [loading, setLoading] = useState(
    () => (getCachedCompanies({ category: 'formed' }) || []).length === 0,
  );
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadCompanies = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (!token) {
        setError('Auth token missing. Please login again.');
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const category = CATEGORY_BY_TAB[activeTab];
      const cached = getCachedCompanies({ category, search: searchTerm });

      if (cached) {
        setCompanies(cached);
        setLoading(false);
      } else if (!isRefresh) {
        setLoading(true);
        setCompanies([]);
      }

      try {
        const list = await fetchCompanies({
          token,
          category,
          search: searchTerm,
        });
        setCompanies(list);
        setError('');
      } catch (err) {
        if (!cached) {
          setCompanies([]);
          setError(err?.message || 'Failed to load companies. Please try again.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, activeTab, searchTerm],
  );

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const loadCompaniesRef = useRef(loadCompanies);
  useEffect(() => {
    loadCompaniesRef.current = loadCompanies;
  }, [loadCompanies]);

  const hasFocused = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasFocused.current) {
        hasFocused.current = true;
        return;
      }
      loadCompaniesRef.current({ isRefresh: true });
    }, []),
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchTerm(searchInput.trim());
    }, 350);
    return () => clearTimeout(timeoutId);
  }, [searchInput]);

  const mappedCompanies = useMemo(
    () =>
      companies.map(company => {
        const name =
          company.companyName || company.alternateCompanyName || 'Unnamed Company';
        const status = company.registrationStatus || 'pending';
        const { statusColor, bgColor } = getStatusStyle(status, colors, isDark);
        const country = company.countryOfIncorporation || 'N/A';
        const state = company.stateOfRegistration;
        const shareholderCount = company.shareholders?.length || 0;
        const stakeholderLabel = getStakeholderLabels(company).singular;
        return {
          id: company._id || company.id,
          name,
          type: company.companyType || 'N/A',
          country: state ? `${country} (${state})` : country,
          shareholders: `${shareholderCount} ${stakeholderLabel.toLowerCase()}${shareholderCount === 1 ? '' : 's'}`,
          status: String(status).replace(/_/g, ' ').toUpperCase(),
          statusColor,
          bgColor,
          raw: company,
        };
      }),
    [companies, colors, isDark],
  );

  const stats = useMemo(() => {
    const countByStatus = status =>
      companies.filter(
        company =>
          String(company.registrationStatus || '').toLowerCase() === status,
      ).length;
    return {
      total: companies.length,
      active: countByStatus('active'),
      pending: countByStatus('pending'),
      inactive: countByStatus('inactive'),
    };
  }, [companies]);

  const handleDelete = item => {
    Alert.alert(
      'Delete company',
      `Are you sure you want to delete "${item.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCompany({ token, companyId: item.id });
              invalidateCompaniesCache();
              loadCompanies({ isRefresh: true });
            } catch (err) {
              Alert.alert('Delete failed', err?.message || 'Please try again.');
            }
          },
        },
      ],
    );
  };

  const openCompany = item =>
    navigation.navigate('AdminCompanyDetails', {
      companyId: item.id,
      company: item.raw,
    });

  const renderCompany = ({ item }) => (
    <View style={styles.companyCard}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => openCompany(item)}
        accessibilityRole="button"
        accessibilityLabel={`View ${item.name}`}>
        <View style={styles.cardHeader}>
          <View style={styles.cardLeft}>
            <View style={styles.avatarBox}>
              <Text style={styles.avatarText}>{(item.name || '?')[0]}</Text>
            </View>
            <View style={styles.companyInfo}>
              <Text style={styles.companyName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.companyType}>{item.type}</Text>
            </View>
          </View>

          <View style={[styles.statusBadge, { backgroundColor: item.bgColor }]}>
            <Text style={[styles.statusText, { color: item.statusColor }]} numberOfLines={1}>
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.cardDetailsSection}>
          <View style={styles.footerDetail}>
            <Ionicons name="globe-outline" size={14} color={colors.muted} />
            <Text style={styles.footerText} numberOfLines={1}>{item.country}</Text>
          </View>
          <View style={styles.footerDetail}>
            <Ionicons name="people-outline" size={14} color={colors.muted} />
            <Text style={styles.footerText}>{item.shareholders}</Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Action Buttons Row (View, Edit, Delete) */}
      <View style={styles.cardActionsFooter}>
        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => openCompany(item)}>
          <Ionicons name="eye-outline" size={15} color={colors.palette.hex_4f46e5} />
          <Text style={[styles.actionText, { color: colors.palette.hex_4f46e5 }]}>View</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() =>
            navigation.navigate('EditCompany', {
              companyId: item.id,
              company: item.raw,
            })
          }>
          <Ionicons name="create-outline" size={15} color={colors.palette.hex_2563eb} />
          <Text style={[styles.actionText, { color: colors.palette.hex_2563eb }]}>Edit</Text>
        </TouchableOpacity>

        {/* <TouchableOpacity style={styles.actionItem} onPress={() => handleDelete(item)}>
          <Ionicons name="trash-outline" size={15} color={colors.danger} />
          <Text style={[styles.actionText, { color: colors.danger }]}>Delete</Text>
        </TouchableOpacity> */}
      </View>
    </View>
  );

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.stateBox}>
          <ActivityIndicator size="large" color={colors.palette.hex_4f46e5} />
          <Text style={styles.stateText}>Loading companies...</Text>
        </View> 
      );
    }
    if (error) {
      return (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => loadCompanies()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View style={styles.stateBox}>
        <Ionicons name="business-outline" size={32} color={colors.subtle} />
        <Text style={styles.stateText}>No companies found</Text>
      </View>
    );
  };

  const listHeader = (
    <>
      {/* Top Action Buttons */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.topActionsContainer}>
        <TouchableOpacity
          style={styles.primaryActionButton}
          onPress={() => navigation.navigate('NewCompany')}>
          <Ionicons name="add" size={18} color={colors.palette.hex_ffffff} />
          <Text style={styles.actionButtonText}>Register Company</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryActionButton}
          onPress={() => navigation.navigate('AdminCompanyRequests')}>
          <Ionicons name="file-tray-full-outline" size={16} color={colors.palette.hex_d97706} />
          <Text style={[styles.actionButtonText, { color: colors.palette.hex_d97706 }]}>Company Requests</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryActionButton}
          onPress={() => navigation.navigate('AdminCompaniesWithoutDocuments')}>
          <Ionicons name="document-text-outline" size={16} color={colors.palette.hex_e11d48} />
          <Text style={[styles.actionButtonText, { color: colors.palette.hex_e11d48 }]}>Missing Docs</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryActionButton}
          onPress={() => navigation.navigate('AdminBulkEdit')}>
          <Ionicons name="create-outline" size={16} color={colors.palette.hex_7c3aed} />
          <Text style={[styles.actionButtonText, { color: colors.palette.hex_7c3aed }]}>Bulk Edit</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Horizontal Stats Cards */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Total</Text>
          <Text style={styles.statValue}>{stats.total}</Text>
        </View>

        <View style={[styles.statCard, styles.statCardActive]}>
          <Text style={[styles.statLabel, styles.statLabelActive]}>Active</Text>
          <Text style={[styles.statValue, styles.statValueActive]}>{stats.active}</Text>
        </View>

        <View style={[styles.statCard, styles.statCardPending]}>
          <Text style={[styles.statLabel, styles.statLabelPending]}>Pending</Text>
          <Text style={[styles.statValue, styles.statValuePending]}>{stats.pending}</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Inactive</Text>
          <Text style={styles.statValue}>{stats.inactive}</Text>
        </View>
      </ScrollView>

      {/* Filter Tabs */}
      <View style={styles.tabsContainer}>
        {['All', 'Prospects', 'External'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, activeTab === tab && styles.activeTabButton]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
              {tab === 'All' ? 'All Companies' : tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search & Filter Bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput
            placeholder="Search company or location..."
            placeholderTextColor={colors.inputPlaceholder}
            style={styles.searchInput}
            value={searchInput}
            onChangeText={setSearchInput}
          />
        </View>
        <TouchableOpacity style={styles.filterIconButton}>
          <Ionicons name="options-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      <Text style={styles.resultsCount}>
        {loading ? 'Loading companies...' : `Showing ${mappedCompanies.length} companies`}
      </Text>
    </>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

      <FlatList
        data={loading ? [] : mappedCompanies}
        keyExtractor={(item, index) => String(item.id || index)}
        renderItem={renderCompany}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadCompanies({ isRefresh: true })}
            colors={[colors.palette.hex_4f46e5]}
            tintColor={colors.palette.hex_4f46e5}
          />
        }
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
      />
    </View>
  );
};

const makeStyles = colors => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 30,
  },
  topActionsContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  primaryActionButton: {
    flexDirection: 'row',
    backgroundColor: colors.palette.hex_4f46e5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 10,
    elevation: 2,
  },
  secondaryActionButton: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 0.4,
    borderColor: colors.border,
  },
  actionButtonText: {
    color: colors.palette.hex_ffffff,
    fontSize: font.bodySmall,
    fontWeight: '600',
    marginLeft: 6,
  },
  statsContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  statCard: {
    width: 110,
    padding: 12,
    borderRadius: 10,
    marginRight: 10,
    justifyContent: 'center',
    borderWidth: 0.4,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  statCardActive: {
    backgroundColor: colors.mode === 'dark' ? colors.palette.rgba_16_185_129_0_15 : colors.palette.hex_ecfdf5,
  },
  statCardPending: {
    backgroundColor: colors.mode === 'dark' ? colors.palette.rgba_234_179_8_0_15 : colors.palette.hex_fef3c7,
  },
  statLabel: {
    color: colors.muted,
    fontSize: font.sm,
    marginBottom: 4,
  },
  statLabelActive: {
    color: colors.mode === 'dark' ? colors.palette.hex_34d399 : colors.palette.hex_059669,
  },
  statLabelPending: {
    color: colors.mode === 'dark' ? colors.palette.hex_fbbf24 : colors.palette.hex_d97706,
  },
  statValue: {
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: 'bold',
  },
  statValueActive: {
    color: colors.mode === 'dark' ? colors.palette.hex_34d399 : colors.palette.hex_059669,
  },
  statValuePending: {
    color: colors.mode === 'dark' ? colors.palette.hex_fbbf24 : colors.palette.hex_d97706,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: 8,
    padding: 4,
    marginBottom: 14,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTabButton: {
    backgroundColor: colors.surface,
    elevation: 1,
  },
  tabText: {
    color: colors.muted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  activeTabText: {
    color: colors.text,
    fontWeight: 'bold',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.inputBackground,
    borderRadius: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
    height: 48,
    borderWidth: 0.4,
    borderColor: colors.inputBorder,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: font.bodySmall,
    marginLeft: 8,
  },
  filterIconButton: {
    backgroundColor: colors.surface,
    width: 48,
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    borderWidth: 0.4,
    borderColor: colors.border,
  },
  resultsCount: {
    color: colors.muted,
    fontSize: font.sm,
    marginBottom: 12,
  },
  companyCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 0.4,
    borderColor: colors.border,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  avatarBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.mode === 'dark' ? colors.palette.rgba_79_70_229_0_15 : colors.palette.hex_eef2ff,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarText: {
    color: colors.palette.hex_4f46e5,
    fontSize: font.lg,
    fontWeight: 'bold',
  },
  companyInfo: {
    flex: 1,
  },
  companyName: {
    color: colors.text,
    fontSize: font.base,
    fontWeight: 'bold',
  },
  companyType: {
    color: colors.muted,
    fontSize: font.small,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    maxWidth: 130,
  },
  statusText: {
    fontSize: font.caption,
    fontWeight: 'bold',
  },
  cardDetailsSection: {
    flexDirection: 'row',
    borderTopWidth: 0.4,
    borderTopColor: colors.border,
    paddingTop: 10,
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  footerDetail: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerText: {
    color: colors.muted,
    fontSize: font.small,
    marginLeft: 4,
  },
  cardActionsFooter: {
    flexDirection: 'row',
    borderTopWidth: 0.4,
    borderTopColor: colors.border,
    paddingTop: 10,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  actionText: {
    fontSize: font.sm,
    fontWeight: '600',
    marginLeft: 4,
  },
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 16,
  },
  stateText: {
    color: colors.muted,
    fontSize: font.bodySmall,
    marginTop: 10,
  },
  errorText: {
    color: colors.danger,
    fontSize: font.bodySmall,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 12,
    backgroundColor: colors.palette.hex_4f46e5,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: {
    color: colors.palette.hex_ffffff,
    fontSize: font.sm,
    fontWeight: '600',
  },
});

export default CompanyManagementScreen;
