import { font } from '../../../theme/typography';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppSelector } from '../../../store/hooks';
import { useThemeColors } from '../../../theme/colors';
import {
  fetchCompaniesWithoutDocuments,
  setMissingDocumentFlag,
} from '../documents/api/adminMissingDocumentsApi';

const formatDate = value => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getStatusStyle = (status, colors, isDark) => {
  switch (String(status || '').toLowerCase()) {
    case 'active':
      return isDark ? { color: '#34D399', backgroundColor: 'rgba(16,185,129,0.15)' } : { color: '#15803D', backgroundColor: '#DCFCE7' };
    case 'pending':
      return isDark ? { color: '#FBBF24', backgroundColor: 'rgba(234,179,8,0.15)' } : { color: '#B45309', backgroundColor: '#FEF3C7' };
    case 'in review':
      return isDark ? { color: '#A78BFA', backgroundColor: 'rgba(139,92,246,0.15)' } : { color: '#6D28D9', backgroundColor: '#EDE9FE' };
    case 'rejected':
      return isDark ? { color: '#F87171', backgroundColor: 'rgba(239,68,68,0.15)' } : { color: '#B91C1C', backgroundColor: '#FEE2E2' };
    case 'inactive':
      return isDark ? { color: colors.muted, backgroundColor: colors.surfaceAlt || colors.surface } : { color: '#475569', backgroundColor: '#F1F5F9' };
    default:
      return isDark ? { color: colors.muted, backgroundColor: colors.surfaceAlt || colors.surface } : { color: '#475569', backgroundColor: '#F1F5F9' };
  }
};

const AdminCompaniesWithoutDocumentsScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const isDark = colors.mode === 'dark';
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const token = useAppSelector(state => state.auth.token);
  const [companies, setCompanies] = useState([]);
  const [totalCompanies, setTotalCompanies] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [updatingCompanyId, setUpdatingCompanyId] = useState(null);

  const loadCompanies = useCallback(
    async (isRefresh = false) => {
      if (!token) {
        setError('Auth token missing. Please login again.');
        setLoading(false);
        setRefreshing(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const result = await fetchCompaniesWithoutDocuments(token);
        setCompanies(result.companies);
        setTotalCompanies(result.totalCompanies);
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useFocusEffect(
    useCallback(() => {
      loadCompanies();
    }, [loadCompanies]),
  );

  const filteredCompanies = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return companies;
    return companies.filter(company =>
      String(company.companyName || '')
        .toLowerCase()
        .includes(query),
    );
  }, [companies, search]);

  const pendingCompanies = filteredCompanies.filter(
    company => !company.missingDocumentFlagged,
  );
  const selectedCompanies = filteredCompanies.filter(
    company => company.missingDocumentFlagged,
  );

  const toggleSelected = async company => {
    const companyId = company._id;
    const nextFlag = !company.missingDocumentFlagged;
    setCompanies(current =>
      current.map(item =>
        item._id === companyId
          ? { ...item, missingDocumentFlagged: nextFlag }
          : item,
      ),
    );
    setUpdatingCompanyId(companyId);
    try {
      await setMissingDocumentFlag({
        token,
        companyId,
        flagged: nextFlag,
      });
    } catch (updateError) {
      setCompanies(current =>
        current.map(item =>
          item._id === companyId
            ? { ...item, missingDocumentFlagged: !nextFlag }
            : item,
        ),
      );
      Alert.alert('Unable to update selection', updateError.message);
    } finally {
      setUpdatingCompanyId(null);
    }
  };

  const renderCompany = ({ item }) => {
    const status = getStatusStyle(item.registrationStatus, colors, isDark);
    const selected = Boolean(item.missingDocumentFlagged);
    const location = [item.countryOfIncorporation, item.stateOfRegistration]
      .filter(Boolean)
      .join(' / ');

    return (
      <View
        key={item._id}
        style={[styles.companyCard, selected && styles.selectedCard]}
      >
        <TouchableOpacity
          style={styles.companyDetails}
          activeOpacity={0.75}
          onPress={() =>
            navigation.navigate('AdminCompanyDetails', {
              companyId: item._id,
              company: item,
            })
          }
        >
          <View style={styles.companyTitleRow}>
            <Text style={styles.companyName} numberOfLines={2}>
              {item.companyName || 'Unnamed company'}
            </Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: status.backgroundColor },
              ]}
            >
              <Text style={[styles.statusText, { color: status.color }]}>
                {item.registrationStatus || 'Unknown'}
              </Text>
            </View>
          </View>
          {item.registrationNumber ? (
            <Text style={styles.companyMeta} numberOfLines={1}>
              #{item.registrationNumber}
            </Text>
          ) : null}
          <Text style={styles.companyMeta} numberOfLines={1}>
            {[item.companyType, location].filter(Boolean).join(' · ') ||
              'Company details unavailable'}
          </Text>
          <Text style={styles.companyMeta}>
            Registered {formatDate(item.createdAt)}
          </Text>
        </TouchableOpacity>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.selectAction}
            accessibilityRole="checkbox"
            accessibilityState={{
              checked: selected,
              disabled: updatingCompanyId === item._id,
            }}
            accessibilityLabel={`${selected ? 'Unselect' : 'Select'} ${
              item.companyName || 'company'
            }`}
            disabled={updatingCompanyId === item._id}
            onPress={() => toggleSelected(item)}
          >
            {updatingCompanyId === item._id ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <View
                style={[styles.checkbox, selected && styles.checkboxSelected]}
              >
                {selected ? (
                  <Ionicons name="checkmark" size={14} color={colors.buttonText} />
                ) : null}
              </View>
            )}
            <Text style={styles.selectText}>
              {selected ? 'Selected' : 'Select for review'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.uploadButton}
            accessibilityRole="button"
            accessibilityLabel={`Upload documents for ${
              item.companyName || 'company'
            }`}
            onPress={() =>
              navigation.navigate('UploadCompanyDocument', {
                companyId: item._id,
                company: item,
              })
            }
          >
            <Ionicons name="cloud-upload-outline" size={16} color={colors.buttonText} />
            <Text style={styles.uploadButtonText}>Upload</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderSection = (title, subtitle, data, emptyText) => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleWrap}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionCount}>{data.length}</Text>
        </View>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
      {data.length ? (
        data.map(company => renderCompany({ item: company }))
      ) : (
        <Text style={styles.emptySectionText}>{emptyText}</Text>
      )}
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <View
        style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 8 }]}
      >
        <TouchableOpacity
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={21} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Missing Documents</Text>
          <Text style={styles.subtitle}>
            Companies with no uploaded documents
          </Text>
        </View>
        <TouchableOpacity
          style={styles.refreshButton}
          accessibilityRole="button"
          accessibilityLabel="Refresh missing documents"
          onPress={() => loadCompanies(true)}
          disabled={refreshing}
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <Ionicons name="refresh-outline" size={20} color={colors.accent} />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 20 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadCompanies(true)}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Ionicons name="document-text-outline" size={21} color={colors.accent} />
          </View>
          <Text style={styles.summaryText}>
            <Text style={styles.summaryCount}>{companies.length}</Text>
            {' of '}
            <Text style={styles.summaryCount}>{totalCompanies}</Text>
            {' companies have no documents uploaded.'}
          </Text>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={colors.subtle} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search company name"
            placeholderTextColor={colors.subtle}
            returnKeyType="search"
          />
          {search ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setSearch('')}
            >
              <Ionicons name="close-circle" size={18} color={colors.subtle} />
            </TouchableOpacity>
          ) : null}
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle-outline" size={20} color={colors.danger} />
            <View style={styles.errorCopy}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={() => loadCompanies()}>
                <Text style={styles.retryText}>Try again</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
        {loading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={styles.loadingText}>Loading companies...</Text>
          </View>
        ) : filteredCompanies.length === 0 && !error ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="checkmark-circle-outline"
              size={34}
              color={colors.success || "#16A34A"}
            />
            <Text style={styles.emptyText}>
              {companies.length
                ? 'No companies match your search.'
                : 'Every company has at least one document uploaded.'}
            </Text>
          </View>
        ) : (
          <>
            {renderSection(
              'Pending Review',
              'Select companies after reviewing their missing documents.',
              pendingCompanies,
              'Nothing pending — everything has been reviewed.',
            )}
            {selectedCompanies.length
              ? renderSection(
                  'Selected',
                  'Marked as needing a document upload.',
                  selectedCompanies,
                  '',
                )
              : null}
          </>
        )}
      </ScrollView>
    </View>
  );
};

export default AdminCompaniesWithoutDocumentsScreen;

const makeStyles = (colors, isDark) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { padding: 6, marginRight: 8 },
  headerCopy: { flex: 1 },
  title: { color: colors.text, fontSize: font.md, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: font.xs, marginTop: 2 },
  refreshButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: isDark ? colors.surfaceAlt || colors.surface : '#EEF2FF',
  },
  content: { padding: 16 },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  summaryIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: isDark ? colors.surfaceAlt || colors.surface : '#EEF2FF',
    marginRight: 11,
  },
  summaryText: { flex: 1, color: colors.muted, fontSize: font.sm, lineHeight: 20 },
  summaryCount: { color: colors.text, fontWeight: '800' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    color: colors.text,
    fontSize: font.sm,
  },
  section: {
    marginBottom: 14,
    padding: 13,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: { marginBottom: 10 },
  sectionTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { color: colors.text, fontSize: font.base, fontWeight: '800' },
  sectionCount: {
    color: colors.muted,
    fontSize: font.xs,
    fontWeight: '700',
    backgroundColor: isDark ? colors.surfaceAlt || colors.surface : '#F1F5F9',
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  sectionSubtitle: { color: colors.muted, fontSize: font.xs, marginTop: 4 },
  companyCard: {
    padding: 11,
    marginTop: 8,
    borderWidth: 0.4,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  selectedCard: { backgroundColor: isDark ? colors.surfaceAlt || colors.surface : '#EEF2FF', borderColor: '#C7D2FE' },
  companyTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  companyName: {
    flex: 1,
    color: colors.text,
    fontSize: font.sm,
    fontWeight: '700',
  },
  statusBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 12 },
  statusText: {
    fontSize: font.caption,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  companyMeta: { color: colors.muted, fontSize: font.xs, marginTop: 5 },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 0.4,
    borderTopColor: colors.border,
  },
  selectAction: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 34,
    flex: 1,
  },
  checkbox: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 5,
    backgroundColor: colors.surface,
    marginRight: 7,
  },
  checkboxSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  selectText: { color: colors.muted, fontSize: font.xs, fontWeight: '600' },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.accent,
  },
  uploadButtonText: { color: colors.buttonText, fontSize: font.xs, fontWeight: '700' },
  emptySectionText: {
    color: colors.muted,
    fontSize: font.sm,
    textAlign: 'center',
    paddingVertical: 14,
  },
  loadingState: { alignItems: 'center', paddingVertical: 35 },
  loadingText: { color: colors.muted, fontSize: font.sm, marginTop: 10 },
  emptyCard: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 34,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: {
    color: colors.muted,
    fontSize: font.sm,
    textAlign: 'center',
    marginTop: 9,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    marginBottom: 12,
    borderRadius: 10,
    backgroundColor: isDark ? 'rgba(239,68,68,0.12)' : '#FEF2F2',
  },
  errorCopy: { flex: 1, marginLeft: 8 },
  errorText: { color: colors.danger, fontSize: font.xs },
  retryText: {
    color: colors.accent,
    fontSize: font.xs,
    fontWeight: '700',
    marginTop: 7,
  },
});
