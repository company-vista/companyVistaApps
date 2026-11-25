import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  RefreshControl,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppSelector } from '../../../../store/hooks';
import { useThemeColors, useResolvedThemeMode } from '../../../../theme/colors';
import {
  bulkUpdateCompanies,
  invalidateCompaniesCache,
} from '../../company/api/companyApi';
import ScreenShell from '../../company/components/ScreenShell';
import TopNav from '../../company/components/TopNav';
import {
  fetchCompaniesForBulkEdit,
  updateCompanyCompliance,
} from '../api/bulkEditApi';
import BulkEditSection from '../components/BulkEditSection';
import CompanyRow from '../components/CompanyRow';
import FilterSection from '../components/FilterSection';
import { makeBulkEditStyles } from '../components/bulkEditStyles';
import {
  EMPTY_BULK_COMPANY,
  EMPTY_BULK_COMPLIANCE,
  EMPTY_DATE_FILTERS,
  EMPTY_FILTERS,
  applyBulkEdits,
  buildFilterOptions,
  buildFilterStats,
  buildOriginalEinMap,
  cloneCompanies,
  filterCompanies,
  getCompanyId,
  isCompleteEin,
} from '../utils/bulkEditUtils';

const ITEMS_PER_PAGE = 50;

const AdminBulkEditScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const isDark = useResolvedThemeMode() === 'dark';
  const styles = useMemo(() => makeBulkEditStyles(colors), [colors]);
  const token = useAppSelector(state => state.auth.token);

  const [companies, setCompanies] = useState([]);
  const [originalCompanies, setOriginalCompanies] = useState([]);
  const [editedCompanies, setEditedCompanies] = useState(() => new Set());
  const [selectedRows, setSelectedRows] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState(() => ({ ...EMPTY_FILTERS }));
  const [dateFilters, setDateFilters] = useState(() => ({ ...EMPTY_DATE_FILTERS }));

  const [bulkEditData, setBulkEditData] = useState(() => ({ ...EMPTY_BULK_COMPANY }));
  const [bulkComplianceData, setBulkComplianceData] = useState(() => ({
    ...EMPTY_BULK_COMPLIANCE,
  }));

  const [showFilters, setShowFilters] = useState(false);
  const [showBulkPanel, setShowBulkPanel] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const loadCompanies = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (!token) {
        setError('Auth token missing. Please login again.');
        setLoading(false);
        setRefreshing(false);
        return;
      }
      if (!isRefresh) setLoading(true);
      try {
        const list = await fetchCompaniesForBulkEdit({ token });
        setCompanies(list);
        setOriginalCompanies(cloneCompanies(list));
        setEditedCompanies(new Set());
        setSelectedRows(new Set());
        setError('');
      } catch (err) {
        setError(err?.message || 'Failed to load companies. Please try again.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const loadRef = useRef(loadCompanies);
  useEffect(() => {
    loadRef.current = loadCompanies;
  }, [loadCompanies]);

  const hasFocused = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasFocused.current) {
        hasFocused.current = true;
        return;
      }
      loadRef.current({ isRefresh: true });
    }, []),
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: searchInput.trim() }));
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchInput]);

  const filterOptions = useMemo(() => buildFilterOptions(companies), [companies]);
  const filterStats = useMemo(() => buildFilterStats(companies), [companies]);
  const originalEinById = useMemo(
    () => buildOriginalEinMap(originalCompanies),
    [originalCompanies],
  );

  const filteredCompanies = useMemo(
    () =>
      filterCompanies({
        companies,
        filters,
        dateFilters,
        originalEinById,
      }),
    [companies, filters, dateFilters, originalEinById],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCompanies.length / ITEMS_PER_PAGE),
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [filters, dateFilters]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedCompanies = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCompanies.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredCompanies, currentPage]);

  const syncEditedFlag = useCallback(
    (id, updatedCompany) => {
      const original = originalCompanies.find(c => getCompanyId(c) === id);
      const isUnchanged =
        updatedCompany &&
        original &&
        JSON.stringify(updatedCompany) === JSON.stringify(original);

      setEditedCompanies(prev => {
        const next = new Set(prev);
        if (isUnchanged) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [originalCompanies],
  );

  const handleCompanyChange = useCallback(
    (id, field, value) => {
      const current = companies.find(c => getCompanyId(c) === id);
      const updated = current ? { ...current, [field]: value } : null;
      setCompanies(prev =>
        prev.map(company => (getCompanyId(company) === id ? updated || company : company)),
      );
      syncEditedFlag(id, updated);
    },
    [companies, syncEditedFlag],
  );

  const handleComplianceChange = useCallback(
    (id, field, value) => {
      const current = companies.find(c => getCompanyId(c) === id);
      const updated = current
        ? { ...current, compliance: { ...current.compliance, [field]: value } }
        : null;
      setCompanies(prev =>
        prev.map(company => (getCompanyId(company) === id ? updated || company : company)),
      );
      syncEditedFlag(id, updated);
    },
    [companies, syncEditedFlag],
  );

  const commitEin = useCallback(
    (id, formatted) => {
      handleCompanyChange(id, 'Ein', formatted);
      if (isCompleteEin(formatted)) {
        setSelectedRows(prev => new Set(prev).add(id));
      }
    },
    [handleCompanyChange],
  );

  const toggleRowSelection = useCallback(id => {
    setSelectedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAllRows = useCallback(() => {
    setSelectedRows(prev => {
      const allSelected =
        paginatedCompanies.length > 0 &&
        paginatedCompanies.every(company => prev.has(getCompanyId(company)));
      if (allSelected) return new Set();
      const next = new Set(prev);
      paginatedCompanies.forEach(company => next.add(getCompanyId(company)));
      return next;
    });
  }, [paginatedCompanies]);

  const handleFilterChange = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleDateFilterChange = useCallback((key, value) => {
    setDateFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const clearFilters = useCallback(() => {
    setSearchInput('');
    setFilters({ ...EMPTY_FILTERS });
    setDateFilters({ ...EMPTY_DATE_FILTERS });
  }, []);

  const handleBulkChange = useCallback((key, value) => {
    setBulkEditData(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleComplianceBulkChange = useCallback((key, value) => {
    setBulkComplianceData(prev => ({ ...prev, [key]: value }));
  }, []);

  const applyBulkEditsToSelected = useCallback(() => {
    if (selectedRows.size === 0) {
      Alert.alert('No selection', 'Please select at least one company first.');
      return;
    }
    setCompanies(prev =>
      applyBulkEdits({
        companies: prev,
        selectedRows,
        bulkEditData,
        bulkComplianceData,
      }),
    );
    setEditedCompanies(prev => {
      const next = new Set(prev);
      selectedRows.forEach(id => next.add(id));
      return next;
    });
    setBulkEditData({ ...EMPTY_BULK_COMPANY });
    setBulkComplianceData({ ...EMPTY_BULK_COMPLIANCE });
    Alert.alert(
      'Changes applied',
      `Bulk edits applied to ${selectedRows.size} company${selectedRows.size === 1 ? '' : 'ies'}.`,
    );
  }, [selectedRows, bulkEditData, bulkComplianceData]);

  const handleSaveAll = useCallback(async () => {
    if (editedCompanies.size === 0) {
      Alert.alert('No changes', 'There are no changes to save.');
      return;
    }
    if (!token) {
      Alert.alert('Session expired', 'Please login again.');
      return;
    }

    setSaving(true);
    try {
      const changedCompanies = companies.filter(company =>
        editedCompanies.has(getCompanyId(company)),
      );
      if (changedCompanies.length === 0) {
        Alert.alert('No changes', 'There are no changes to save.');
        return;
      }

      await bulkUpdateCompanies({ token, companies: changedCompanies });
      await Promise.all(
        changedCompanies.map(company =>
          updateCompanyCompliance({
            token,
            companyId: getCompanyId(company),
            payload: company.compliance || {},
          }),
        ),
      );

      setOriginalCompanies(cloneCompanies(companies));
      setEditedCompanies(new Set());
      setSelectedRows(new Set());
      invalidateCompaniesCache();
      Alert.alert(
        'Saved',
        `Successfully saved ${changedCompanies.length} company${changedCompanies.length === 1 ? '' : 'ies'}.`,
      );
    } catch (err) {
      Alert.alert('Save failed', err?.message || 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  }, [companies, editedCompanies, token]);

  const renderCompany = useCallback(
    ({ item }) => (
      <CompanyRow
        company={item}
        selected={selectedRows.has(getCompanyId(item))}
        edited={editedCompanies.has(getCompanyId(item))}
        dateFilters={dateFilters}
        onToggleSelect={toggleRowSelection}
        onChangeField={handleCompanyChange}
        onChangeCompliance={handleComplianceChange}
        onCommitEin={commitEin}
        onView={() =>
          navigation.navigate('AdminCompanyDetails', {
            companyId: getCompanyId(item),
            company: item,
          })
        }
        styles={styles}
        colors={colors}
      />
    ),
    [
      selectedRows,
      editedCompanies,
      dateFilters,
      toggleRowSelection,
      handleCompanyChange,
      handleComplianceChange,
      commitEin,
      navigation,
      styles,
      colors,
    ],
  );

  const listHeader = useMemo(
    () => (
      <View>
        {error ? (
          <View style={styles.warningBanner}>
            <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
            <Text style={styles.warningText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total</Text>
            <Text style={styles.statValue}>{filterStats.total}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Selected</Text>
            <Text style={styles.statValue}>{selectedRows.size}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Edited</Text>
            <Text style={styles.statValue}>{editedCompanies.size}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Page</Text>
            <Text style={styles.statValue}>
              {currentPage}/{totalPages}
            </Text>
          </View>
        </View>

        <FilterSection
          expanded={showFilters}
          onToggle={() => setShowFilters(value => !value)}
          filters={filters}
          dateFilters={dateFilters}
          filterOptions={filterOptions}
          onFilterChange={handleFilterChange}
          onDateFilterChange={handleDateFilterChange}
          onClear={clearFilters}
          styles={styles}
          colors={colors}
        />

        <BulkEditSection
          expanded={showBulkPanel}
          onToggle={() => setShowBulkPanel(value => !value)}
          bulkEditData={bulkEditData}
          bulkComplianceData={bulkComplianceData}
          onBulkChange={handleBulkChange}
          onComplianceChange={handleComplianceBulkChange}
          selectedCount={selectedRows.size}
          onApply={applyBulkEditsToSelected}
          styles={styles}
          colors={colors}
        />

        <View style={styles.pagination}>
          <TouchableOpacity
            style={[
              styles.pageButton,
              currentPage === 1 && styles.pageButtonDisabled,
            ]}
            onPress={() => setCurrentPage(page => Math.max(1, page - 1))}
            disabled={currentPage === 1}>
            <Ionicons name="chevron-back" size={16} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.pageText}>
            {filteredCompanies.length === 0
              ? 'No companies'
              : `${(currentPage - 1) * ITEMS_PER_PAGE + 1}-${Math.min(
                  currentPage * ITEMS_PER_PAGE,
                  filteredCompanies.length,
                )} of ${filteredCompanies.length}`}
          </Text>
          <TouchableOpacity
            style={[
              styles.pageButton,
              currentPage >= totalPages && styles.pageButtonDisabled,
            ]}
            onPress={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
            disabled={currentPage >= totalPages}>
            <Ionicons name="chevron-forward" size={16} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.listSearchRow}>
          <View style={styles.listSearchInputWrap}>
            <Ionicons name="search-outline" size={16} color={colors.muted} />
            <TextInput
              style={styles.listSearchInput}
              placeholder="Search company..."
              placeholderTextColor={colors.inputPlaceholder}
              value={searchInput}
              onChangeText={setSearchInput}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              selectionColor={colors.accent}
            />
            {searchInput ? (
              <TouchableOpacity
                onPress={() => setSearchInput('')}
                hitSlop={8}
                accessibilityRole="button">
                <Ionicons name="close-circle" size={16} color={colors.muted} />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            style={styles.selectAllButton}
            onPress={toggleAllRows}
            disabled={paginatedCompanies.length === 0}
            activeOpacity={0.8}>
            <Ionicons
              name={
                paginatedCompanies.length > 0 &&
                paginatedCompanies.every(company => selectedRows.has(getCompanyId(company)))
                  ? 'checkbox-outline'
                  : 'square-outline'
              }
              size={15}
              color={colors.accent}
            />
            <Text style={styles.selectAllText}>Select all on this page</Text>
          </TouchableOpacity>
        </View>
      </View>
    ),
    [
      error,
      colors,
      styles,
      filterStats,
      selectedRows,
      paginatedCompanies,
      toggleAllRows,
      editedCompanies.size,
      currentPage,
      totalPages,
      showFilters,
      searchInput,
      filters,
      dateFilters,
      filterOptions,
      handleFilterChange,
      handleDateFilterChange,
      clearFilters,
      showBulkPanel,
      bulkEditData,
      bulkComplianceData,
      handleBulkChange,
      handleComplianceBulkChange,
      applyBulkEditsToSelected,
      filteredCompanies.length,
    ],
  );

  const renderEmpty = useCallback(
    () => (
      <View style={styles.emptyState}>
        <Ionicons name="business-outline" size={38} color={colors.subtle} />
        <Text style={styles.emptyText}>No companies found</Text>
        <Text style={styles.emptyHint}>Try adjusting your filters</Text>
        <TouchableOpacity style={styles.emptyActionButton} onPress={clearFilters}>
          <Text style={styles.actionButtonText}>Clear all filters</Text>
        </TouchableOpacity>
      </View>
    ),
    [styles, colors, clearFilters],
  );

  if (loading && companies.length === 0) {
    return (
      <ScreenShell>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={colors.surface}
          translucent
        />
        <TopNav navigation={navigation} title="Bulk Company Edit" />
        <View style={styles.emptyState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.emptyText}>Loading companies...</Text>
          <Text style={styles.emptyHint}>Please wait while we fetch your data</Text>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.surface}
        translucent
      />
      <TopNav
        navigation={navigation}
        title="Bulk Company Edit"
        right={
          <TouchableOpacity
            onPress={handleSaveAll}
            disabled={saving || editedCompanies.size === 0}
            hitSlop={8}
            style={editedCompanies.size === 0 && styles.actionButtonDisabled}>
            <Ionicons
              name="save-outline"
              size={20}
              color={editedCompanies.size === 0 ? colors.subtle : colors.accent}
            />
          </TouchableOpacity>
        }
      />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={paginatedCompanies}
          keyExtractor={(item, index) => getCompanyId(item) || String(index)}
          renderItem={renderCompany}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadCompanies({ isRefresh: true })}
              colors={[colors.accent]}
              tintColor={colors.accent}
            />
          }
          initialNumToRender={8}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews
        />
        {editedCompanies.size > 0 ? (
          <View style={[styles.bottomBar, { paddingBottom: 12 + insets.bottom }]}>
            <View style={styles.bottomRow}>
              <View style={styles.bottomTextWrap}>
                <Text style={styles.bottomText}>
                  {editedCompanies.size} unsaved change
                  {editedCompanies.size === 1 ? '' : 's'}
                </Text>
                <Text style={styles.bottomSubText}>Don't forget to save your changes</Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  styles.actionButtonPrimary,
                  saving && styles.actionButtonDisabled,
                ]}
                onPress={handleSaveAll}
                disabled={saving}
                activeOpacity={0.85}>
                {saving ? (
                  <ActivityIndicator size="small" color={colors.buttonText} />
                ) : (
                  <Ionicons
                    name="save-outline"
                    size={16}
                    color={colors.buttonText}
                  />
                )}
                <Text style={[styles.actionButtonText, styles.actionButtonTextPrimary]}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </ScreenShell>
  );
};

export default AdminBulkEditScreen;
