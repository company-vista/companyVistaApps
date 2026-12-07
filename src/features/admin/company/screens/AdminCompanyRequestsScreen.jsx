import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { font } from '../../../../theme/typography';
import { useAppSelector } from '../../../../store/hooks';
import { useThemeColors, useResolvedThemeMode } from '../../../../theme/colors';
import {
  fetchCompanyRequests,
  updateCompanyStatus,
} from '../api/companyApi';
import ScreenShell from '../components/ScreenShell';
import TopNav from '../components/TopNav';

const STATUS_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'In Review', value: 'in review' },
  { label: 'Approved', value: 'active' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Rejected', value: 'rejected' },
];

const getStatusMeta = (status, colors, isDark) => {
  const meta = {
    pending: isDark
      ? { label: 'Pending', color: colors.palette.hex_fbbf24, bg: colors.palette.rgba_234_179_8_0_15, dot: colors.palette.hex_f59e0b }
      : { label: 'Pending', color: colors.palette.hex_92400e, bg: colors.palette.hex_fff7ed, dot: colors.palette.hex_f59e0b },
    'in review': isDark
      ? { label: 'In Review', color: colors.palette.hex_60a5fa, bg: colors.palette.rgba_59_130_246_0_15, dot: colors.palette.hex_3b82f6 }
      : { label: 'In Review', color: colors.palette.hex_1e40af, bg: colors.palette.hex_eef2ff, dot: colors.palette.hex_3b82f6 },
    active: isDark
      ? { label: 'Approved', color: colors.palette.hex_34d399, bg: colors.palette.rgba_16_185_129_0_15, dot: colors.palette.hex_10b981 }
      : { label: 'Approved', color: colors.palette.hex_065f46, bg: colors.palette.hex_ecfdf5, dot: colors.palette.hex_10b981 },
    delivered: isDark
      ? { label: 'Delivered', color: colors.palette.hex_a78bfa, bg: colors.palette.rgba_139_92_246_0_15, dot: colors.palette.hex_8b5cf6 }
      : { label: 'Delivered', color: colors.palette.hex_4c1d95, bg: colors.palette.hex_f5f3ff, dot: colors.palette.hex_8b5cf6 },
    rejected: isDark
      ? { label: 'Rejected', color: colors.palette.hex_f87171, bg: colors.palette.rgba_239_68_68_0_15, dot: colors.palette.hex_ef4444 }
      : { label: 'Rejected', color: colors.palette.hex_991b1b, bg: colors.palette.hex_fef2f2, dot: colors.palette.hex_ef4444 },
  };
  return meta[String(status || '').toLowerCase()] || (isDark
    ? { label: status || 'Pending', color: colors.subtle, bg: colors.palette.rgba_148_163_184_0_12, dot: colors.subtle }
    : { label: status || 'Pending', color: colors.muted, bg: colors.palette.hex_f1f5f9, dot: colors.subtle });
};

const getApplicantName = company => {
  const data = company.registrationRequestData || {};
  const director = Array.isArray(data.directors) ? data.directors[0] : null;
  return (
    data.applicantName ||
    [director?.firstName, director?.lastName].filter(Boolean).join(' ') ||
    'Not provided'
  );
};

const getSubmittedDate = company => {
  const value = company.submittedAt || company.createdAt;
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const StatusBadge = ({ status, colors, isDark, styles }) => {
  const meta = getStatusMeta(status, colors, isDark);
  return (
    <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
      <View style={[styles.statusDot, { backgroundColor: meta.dot }]} />
      <Text style={[styles.statusText, { color: meta.color }]}>
        {meta.label}
      </Text>
    </View>
  );
};

const AdminCompanyRequestsScreen = () => {
  const navigation = useNavigation();
  const token = useAppSelector(state => state.auth.token);
  const colors = useThemeColors();
  const isDark = useResolvedThemeMode() === 'dark';
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState('');
  const [messageModal, setMessageModal] = useState({
    visible: false,
    companyId: '',
    status: '',
  });
  const [messageText, setMessageText] = useState('');

  const loadRequests = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (!token) {
        setError('Auth token missing. Please login again.');
        setLoading(false);
        setRefreshing(false);
        return;
      }
      if (!isRefresh) setLoading(true);
      try {
        const list = await fetchCompanyRequests({ token });
        setRequests(list);
        setError('');
      } catch (err) {
        setError(
          err?.message || 'Failed to load company requests. Please try again.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useFocusEffect(
    useCallback(() => {
      loadRequests();
    }, [loadRequests]),
  );

  const stats = useMemo(() => {
    const countByStatus = status =>
      requests.filter(
        request =>
          String(request.registrationStatus || '').toLowerCase() === status,
      ).length;
    return {
      total: requests.length,
      pending: countByStatus('pending'),
      review: countByStatus('in review'),
      approved: countByStatus('active'),
      rejected: countByStatus('rejected'),
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return requests.filter(request => {
      const status = String(request.registrationStatus || '').toLowerCase();
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!query) return true;
      const haystack = [
        request.companyName,
        request.countryOfIncorporation,
        request.companyType,
        request.principalActivity,
        getApplicantName(request),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [requests, searchTerm, statusFilter]);

  const openDetails = request => {
    navigation.navigate('AdminCompanyDetails', {
      companyId: request._id || request.id,
      company: request,
    });
  };

  const openMessageModal = (companyId, status) => {
    setMessageText('');
    setMessageModal({ visible: true, companyId, status });
  };

  const closeMessageModal = () => {
    if (updatingId) return;
    setMessageModal({ visible: false, companyId: '', status: '' });
    setMessageText('');
  };

  const handleStatusUpdate = async () => {
    const { companyId, status } = messageModal;
    if (!companyId || !status) return;
    setUpdatingId(companyId);
    try {
      const updated = await updateCompanyStatus({
        token,
        companyId,
        status,
        message: messageText.trim(),
      });
      const nextStatus = updated?.registrationStatus || status;
      setRequests(current =>
        current.map(item =>
          item._id === companyId || item.id === companyId
            ? { ...item, ...(updated || {}), registrationStatus: nextStatus }
            : item,
        ),
      );
      setMessageModal({ visible: false, companyId: '', status: '' });
      setMessageText('');
      Alert.alert('Status updated', `Request marked as ${getStatusMeta(nextStatus, colors, isDark).label}.`);
    } catch (err) {
      Alert.alert(
        'Update failed',
        err?.message || 'Unable to update the request status.',
      );
    } finally {
      setUpdatingId('');
    }
  };

  const renderRequest = ({ item }) => {
    const status = String(item.registrationStatus || 'pending').toLowerCase();
    const directors = Array.isArray(item.registrationRequestData?.directors)
      ? item.registrationRequestData.directors.length
      : 0;
    const isCompleted = status === 'active' || status === 'delivered';
    const isUpdating = updatingId === (item._id || item.id);

    return (
      <View style={styles.card}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => openDetails(item)}
          accessibilityRole="button">
          <View style={styles.cardHeader}>
            <View style={styles.companyIcon}>
              <Ionicons name="business" size={18} color={colors.palette.hex_4f46e5} />
            </View>
            <View style={styles.companyInfo}>
              <Text style={styles.companyName} numberOfLines={1}>
                {item.companyName || 'Unnamed Company'}
              </Text>
              <View style={styles.metaRow}>
                <StatusBadge status={status} colors={colors} isDark={isDark} styles={styles} />
                {item.companyType ? (
                  <Text style={styles.companyType}>{item.companyType}</Text>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.detailGrid}>
            <View style={styles.detailTile}>
              <Text style={styles.detailLabel}>Applicant</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {getApplicantName(item)}
              </Text>
            </View>
            <View style={styles.detailTile}>
              <Text style={styles.detailLabel}>Submitted</Text>
              <Text style={styles.detailValue}>{getSubmittedDate(item)}</Text>
            </View>
            <View style={styles.detailTile}>
              <Text style={styles.detailLabel}>Country</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {item.countryOfIncorporation || '—'}
              </Text>
            </View>
            <View style={styles.detailTile}>
              <Text style={styles.detailLabel}>Directors</Text>
              <Text style={styles.detailValue}>{directors || '—'}</Text>
            </View>
          </View>

          {item.companyIntroduction ? (
            <Text style={styles.intro} numberOfLines={2}>
              {item.companyIntroduction}
            </Text>
          ) : null}
        </TouchableOpacity>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.viewButton}
            onPress={() => openDetails(item)}>
            <Ionicons name="eye-outline" size={14} color={colors.accent} />
            <Text style={styles.viewButtonText}>View Details</Text>
            <Ionicons name="chevron-forward" size={13} color={colors.accent} />
          </TouchableOpacity>

          {isCompleted ? (
            <View style={styles.completedBox}>
              <Ionicons name="checkmark-circle" size={15} color={colors.palette.hex_059669} />
              <Text style={styles.completedText}>
                {status === 'delivered' ? 'Delivered' : 'Approved'}
              </Text>
            </View>
          ) : (
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionButton, styles.reviewButton]}
                onPress={() => openMessageModal(item._id || item.id, 'in review')}
                disabled={isUpdating}>
                <Ionicons name="refresh" size={12} color={colors.palette.hex_1d4ed8} />
                <Text style={[styles.actionText, styles.reviewActionText]}>
                  In Review
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.deliverButton]}
                onPress={() => openMessageModal(item._id || item.id, 'delivered')}
                disabled={isUpdating}>
                <Ionicons name="checkmark" size={12} color={colors.palette.hex_7c3aed} />
                <Text style={[styles.actionText, styles.deliverActionText]}>
                  Deliver
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.rejectButton]}
                onPress={() => openMessageModal(item._id || item.id, 'rejected')}
                disabled={isUpdating}>
                <Ionicons name="close" size={12} color={colors.palette.hex_991b1b} />
                <Text style={[styles.actionText, styles.rejectActionText]}>
                  Reject
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.stateBox}>
          <ActivityIndicator size="large" color={colors.palette.hex_4f46e5} />
          <Text style={styles.stateText}>Loading requests...</Text>
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => loadRequests()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View style={styles.stateBox}>
        <Ionicons name="file-tray-outline" size={34} color={colors.subtle} />
        <Text style={styles.stateText}>No company requests found</Text>
        <Text style={styles.stateHint}>
          Signup and public-link submissions will appear here.
        </Text>
      </View>
    );
  };

  const listHeader = (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statsContainer}>
        <View style={[styles.statCard, styles.statCardTotal]}>
          <Text style={styles.statLabel}>Total</Text>
          <Text style={[styles.statValue, styles.statValueTotal]}>
            {stats.total}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Pending</Text>
          <Text style={[styles.statValue, styles.statValuePending]}>
            {stats.pending}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>In Review</Text>
          <Text style={[styles.statValue, styles.statValueReview]}>
            {stats.review}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Approved</Text>
          <Text style={[styles.statValue, styles.statValueApproved]}>
            {stats.approved}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Rejected</Text>
          <Text style={[styles.statValue, styles.statValueRejected]}>
            {stats.rejected}
          </Text>
        </View>
      </ScrollView>

      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={colors.muted} />
        <TextInput
          placeholder="Search companies, applicants, countries..."
          placeholderTextColor={colors.inputPlaceholder}
          style={styles.searchInput}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContainer}>
        {STATUS_FILTERS.map(filter => (
          <TouchableOpacity
            key={filter.value}
            style={[
              styles.filterChip,
              statusFilter === filter.value && styles.filterChipActive,
            ]}
            onPress={() => setStatusFilter(filter.value)}>
            <Text
              style={[
                styles.filterChipText,
                statusFilter === filter.value && styles.filterChipTextActive,
              ]}>
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.resultsCount}>
        {loading
          ? 'Loading requests...'
          : `${filteredRequests.length} result${
              filteredRequests.length === 1 ? '' : 's'
            }`}
      </Text>
    </>
  );

  return (
    <ScreenShell>
      <TopNav navigation={navigation} title="Company Requests" />
      <FlatList
        data={loading ? [] : filteredRequests}
        keyExtractor={(item, index) => String(item._id || item.id || index)}
        renderItem={renderRequest}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadRequests({ isRefresh: true });
            }}
            colors={[colors.palette.hex_4f46e5]}
            tintColor={colors.palette.hex_4f46e5}
          />
        }
      />

      <Modal
        visible={messageModal.visible}
        transparent
        animationType="fade"
        onRequestClose={closeMessageModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalTitle}>Update Status</Text>
                <View style={styles.modalStatusRow}>
                  <Text style={styles.modalStatusLabel}>Mark as</Text>
                  <StatusBadge status={messageModal.status} colors={colors} isDark={isDark} styles={styles} />
                </View>
              </View>
              <TouchableOpacity
                style={styles.modalClose}
                onPress={closeMessageModal}
                disabled={Boolean(updatingId)}>
                <Ionicons name="close" size={16} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Message (optional)</Text>
            <TextInput
              style={styles.modalInput}
              value={messageText}
              onChangeText={setMessageText}
              placeholder="Add a message for the client..."
              placeholderTextColor={colors.inputPlaceholder}
              multiline
              textAlignVertical="top"
            />
            <Text style={styles.modalHint}>
              Visible to the client on their tracking page.
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={closeMessageModal}
                disabled={Boolean(updatingId)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSubmit}
                onPress={handleStatusUpdate}
                disabled={Boolean(updatingId)}>
                {updatingId ? (
                  <ActivityIndicator size="small" color={colors.palette.hex_ffffff} />
                ) : (
                  <>
                    <Ionicons name="send" size={13} color={colors.palette.hex_ffffff} />
                    <Text style={styles.modalSubmitText}>Send & Update</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
};

const makeStyles = colors => StyleSheet.create({
  listContent: {
    padding: 16,
    paddingBottom: 30,
  },
  statsContainer: {
    paddingBottom: 14,
  },
  statCard: {
    width: 100,
    padding: 12,
    borderRadius: 10,
    marginRight: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statCardTotal: {
    backgroundColor: colors.mode === 'dark' ? colors.palette.rgba_79_70_229_0_15 : colors.palette.hex_eef2ff,
    borderColor: colors.mode === 'dark' ? colors.palette.rgba_79_70_229_0_15 : colors.palette.hex_c7dff6,
  },
  statLabel: {
    color: colors.muted,
    fontSize: font.sm,
    marginBottom: 4,
  },
  statValue: {
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: 'bold',
  },
  statValueTotal: {
    color: colors.palette.hex_4f46e5,
  },
  statValuePending: {
    color: colors.mode === 'dark' ? colors.palette.hex_fbbf24 : colors.palette.hex_d97706,
  },
  statValueReview: {
    color: colors.mode === 'dark' ? colors.palette.hex_60a5fa : colors.palette.hex_2563eb,
  },
  statValueApproved: {
    color: colors.mode === 'dark' ? colors.palette.hex_34d399 : colors.palette.hex_059669,
  },
  statValueRejected: {
    color: colors.mode === 'dark' ? colors.palette.hex_f87171 : colors.palette.hex_dc2626,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBackground,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 42,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: font.bodySmall,
    marginLeft: 8,
  },
  filtersContainer: {
    paddingBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
    filterChipActive: {
      backgroundColor: colors.buttonBackground,
      borderColor: colors.buttonBackground,
    },
    filterChipText: {
      color: colors.muted,
      fontSize: font.sm,
      fontWeight: '600',
    },
    filterChipTextActive: {
      color: colors.buttonText,
    },
  resultsCount: {
    color: colors.muted,
    fontSize: font.sm,
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  companyIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.mode === 'dark' ? colors.palette.rgba_79_70_229_0_15 : colors.palette.hex_eef2ff,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  companyInfo: {
    flex: 1,
  },
  companyName: {
    color: colors.text,
    fontSize: font.base,
    fontWeight: 'bold',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    flexWrap: 'wrap',
  },
  companyType: {
    color: colors.subtle,
    fontSize: font.small,
    marginLeft: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  statusText: {
    fontSize: font.caption,
    fontWeight: '700',
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
    marginBottom: 8,
  },
  detailTile: {
    width: '50%',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  detailLabel: {
    color: colors.subtle,
    fontSize: font.caption,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  detailValue: {
    color: colors.text,
    fontSize: font.small,
    fontWeight: '600',
  },
  intro: {
    color: colors.muted,
    fontSize: font.small,
    lineHeight: 19,
    marginBottom: 10,
  },
  actions: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  viewButtonText: {
    color: colors.palette.hex_4f46e5,
    fontSize: font.small,
    fontWeight: '600',
    marginHorizontal: 5,
  },
  actionRow: {
    flexDirection: 'row',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginHorizontal: 3,
  },
  reviewButton: {
    backgroundColor: colors.mode === 'dark' ? colors.palette.rgba_59_130_246_0_15 : colors.palette.hex_eef2ff,
    borderColor: colors.mode === 'dark' ? colors.palette.rgba_59_130_246_0_15 : colors.palette.hex_c7dff6,
  },
  deliverButton: {
    backgroundColor: colors.mode === 'dark' ? colors.palette.rgba_139_92_246_0_15 : colors.palette.hex_f5f3ff,
    borderColor: colors.mode === 'dark' ? colors.palette.rgba_139_92_246_0_15 : colors.palette.hex_ede9fe,
  },
  rejectButton: {
    backgroundColor: colors.mode === 'dark' ? colors.palette.rgba_239_68_68_0_15 : colors.palette.hex_fef2f2,
    borderColor: colors.mode === 'dark' ? colors.palette.rgba_239_68_68_0_15 : colors.palette.hex_fecaca,
  },
  actionText: {
    fontSize: font.caption,
    fontWeight: '700',
    marginLeft: 4,
  },
  reviewActionText: {
    color: colors.mode === 'dark' ? colors.palette.hex_60a5fa : colors.palette.hex_1d4ed8,
  },
  deliverActionText: {
    color: colors.mode === 'dark' ? colors.palette.hex_a78bfa : colors.palette.hex_7c3aed,
  },
  rejectActionText: {
    color: colors.mode === 'dark' ? colors.palette.hex_f87171 : colors.palette.hex_991b1b,
  },
  completedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.mode === 'dark' ? colors.palette.rgba_16_185_129_0_15 : colors.palette.hex_ecfdf5,
    borderWidth: 1,
    borderColor: colors.mode === 'dark' ? colors.palette.rgba_16_185_129_0_15 : colors.palette.hex_a7f3d0,
  },
  completedText: {
    color: colors.mode === 'dark' ? colors.palette.hex_34d399 : colors.palette.hex_065f46,
    fontSize: font.small,
    fontWeight: '700',
    marginLeft: 5,
  },
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 16,
  },
  stateText: {
    color: colors.muted,
    fontSize: font.bodySmall,
    marginTop: 10,
    textAlign: 'center',
  },
  stateHint: {
    color: colors.subtle,
    fontSize: font.small,
    marginTop: 4,
    textAlign: 'center',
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 20,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalTitle: {
    color: colors.text,
    fontSize: font.lg,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  modalStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalStatusLabel: {
    color: colors.muted,
    fontSize: font.small,
    marginRight: 6,
  },
  modalClose: {
    width: 30,
    height: 30,
    borderRadius: 7,
    backgroundColor: colors.sheet,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  modalLabel: {
    color: colors.text,
    fontSize: font.small,
    fontWeight: '600',
    marginBottom: 6,
  },
  modalInput: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
    backgroundColor: colors.inputBackground,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: font.small,
  },
  modalHint: {
    color: colors.subtle,
    fontSize: font.caption,
    marginTop: 4,
    marginBottom: 18,
  },
  modalActions: {
    flexDirection: 'row',
  },
  modalCancel: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    marginRight: 6,
  },
  modalCancelText: {
    color: colors.text,
    fontSize: font.small,
    fontWeight: '600',
  },
  modalSubmit: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: colors.palette.hex_4f46e5,
    marginLeft: 6,
  },
  modalSubmitText: {
    color: colors.palette.hex_ffffff,
    fontSize: font.small,
    fontWeight: '700',
    marginLeft: 6,
  },
});

export default AdminCompanyRequestsScreen;
