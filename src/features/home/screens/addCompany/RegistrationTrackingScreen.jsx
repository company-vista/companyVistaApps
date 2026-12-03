import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import axios from 'axios';
import Toast from 'react-native-toast-message';
import { io } from 'socket.io-client';
import { BackButton } from '../../../../components/buttons';
import { useThemeColors, themePalette } from '../../../../theme/colors';
import { font } from '../../../../theme/typography';
import { s } from '../../../../theme/responsive';
import { API_BASE_URL, SOCKET_URL } from '../../../../config/api';
import { useAppSelector } from '../../../../store/hooks';
import { getStateData } from '../../../../utils/jurisdictionData';

const STATUS_FLOW_STANDARD = [
  { value: 'pending', label: 'Application Submitted', desc: 'Your application is in queue for review.', timing: '~1 day', progress: 10 },
  { value: 'under_review', label: 'Under Review', desc: 'Our team is carefully reviewing your application.', timing: '1–2 days', progress: 20 },
  { value: 'action_required', label: 'Action Required', desc: 'Please review and confirm your submitted details.', timing: 'Varies', progress: 25 },
  { value: 'verified', label: 'Verified', desc: 'Your application has been verified and approved.', timing: '1–3 days', progress: 35 },
  { value: 'awaiting_client_approval', label: 'Awaiting Client Approval', desc: 'Please review your final registration details and approve to proceed.', timing: 'Awaiting you', progress: 40 },
  { value: 'payment_pending', label: 'Payment Pending', desc: 'An invoice has been issued — please complete payment to continue.', timing: 'Awaiting payment', progress: 45 },
  { value: 'formation_in_progress', label: 'Formation in Progress', desc: 'We are preparing your company formation documents.', timing: '1–3 days', progress: 50 },
  { value: 'filed_with_state', label: 'Filed with State', desc: 'Documents filed. Normal filing takes 1–3 business days.', timing: '3–16 days', progress: 65 },
  { value: 'company_registered', label: 'Company Registered', desc: 'Congratulations! Your company is now officially registered.', timing: 'Done', progress: 75 },
  { value: 'ein_in_progress', label: 'EIN in Progress', desc: 'We are obtaining your EIN. Regular processing takes 10–15 days.', timing: '10–15 days', progress: 85 },
  { value: 'setup_completed', label: 'Setup Completed', desc: 'All setup processes complete. Final delivery is being prepared.', timing: '1–2 days', progress: 95 },
  { value: 'delivered', label: 'Delivered', desc: 'Your complete company package has been delivered!', timing: 'Done', progress: 100 },
];

const STATUS_FLOW_PREMIUM = [
  { value: 'pending', label: 'Application Submitted', desc: 'Your application is in queue for review.', timing: '~1 day', progress: 8 },
  { value: 'under_review', label: 'Under Review', desc: 'Our team is carefully reviewing your application.', timing: '~1 day', progress: 16 },
  { value: 'action_required', label: 'Action Required', desc: 'Please review and confirm your submitted details.', timing: 'Varies', progress: 20 },
  { value: 'verified', label: 'Verified', desc: 'Your application has been verified and approved.', timing: '~1 day', progress: 28 },
  { value: 'awaiting_client_approval', label: 'Awaiting Client Approval', desc: 'Please review your final registration details and approve to proceed.', timing: 'Awaiting you', progress: 32 },
  { value: 'payment_pending', label: 'Payment Pending', desc: 'An invoice has been issued — please complete payment to continue.', timing: 'Awaiting payment', progress: 36 },
  { value: 'formation_in_progress', label: 'Formation in Progress', desc: 'We are preparing your company formation documents. Express filing: 2–24 hrs.', timing: '1–2 days', progress: 40 },
  { value: 'filed_with_state', label: 'Filed with State', desc: 'Documents filed via express. State approval takes 1–8 days.', timing: '1–8 days', progress: 52 },
  { value: 'company_registered', label: 'Company Registered', desc: 'Congratulations! Your company is now officially registered.', timing: 'Done', progress: 62 },
  { value: 'ein_in_progress', label: 'EIN in Progress', desc: 'We are obtaining your EIN via express processing (10–12 days).', timing: '10–12 days', progress: 74 },
  { value: 'bank_account_setup', label: 'Bank Account Setup', desc: 'Your US business bank account is being set up across 5 partner banks.', timing: 'Concurrent', progress: 85 },
  { value: 'setup_completed', label: 'Setup Completed', desc: 'All setup processes complete. Final delivery is being prepared.', timing: '1–2 days', progress: 93 },
  { value: 'delivered', label: 'Delivered', desc: 'Your complete company package + bank account details have been delivered!', timing: 'Done', progress: 100 },
];

const STATUS_ALIASES = {
  in_review: 'under_review',
  review: 'under_review',
  active: 'delivered',
  completed: 'setup_completed',
  application_submitted: 'pending',
  submitted: 'pending',
  initiated: 'pending',
  not_paid: 'payment_pending',
  unpaid: 'payment_pending',
  payment_failed: 'payment_pending',
  pending_payment: 'payment_pending',
  awaiting_payment: 'payment_pending',
  payment_due: 'payment_pending',
  checkout_pending: 'payment_pending',
  processing_payment: 'payment_pending',
  payment_confirmed: 'company_registered',
  confirmed: 'company_registered',
  paid: 'company_registered',
  registered: 'company_registered',
  approved: 'company_registered',
  processing: 'formation_in_progress',
  kyc_pending: 'formation_in_progress',
  filed: 'filed_with_state',
  ein: 'ein_in_progress',
};

const US_ONLY_STATUSES = new Set(['filed_with_state', 'ein_in_progress']);
const EDITABLE_STATUSES = new Set(['pending', 'under_review', 'action_required', 'rejected']);
const REFRESH_INTERVALS = [10, 20, 30, 60];

function normalizeFlowStatus(status) {
  const normalized = String(status ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  return STATUS_ALIASES[normalized] || normalized || 'pending';
}

function isUsaCompany(country) {
  const value = String(country ?? '').trim().toLowerCase();
  if (!value) return true;
  return ['usa', 'us', 'united states', 'united states of america'].includes(value);
}

function getStatusFlow(pkg, country) {
  const flow = pkg === 'premium' ? STATUS_FLOW_PREMIUM : STATUS_FLOW_STANDARD;
  if (!isUsaCompany(country)) return flow.filter(step => !US_ONLY_STATUSES.has(step.value));
  return flow;
}

function getStatusConfig(status, flow) {
  if (status === 'rejected') {
    return { value: 'rejected', label: 'Application Rejected', desc: 'Unfortunately, your application could not be approved.', timing: '—', progress: 0, isRejected: true };
  }
  return flow.find(step => step.value === status) || flow[0];
}

function getStatusIndex(status, flow) {
  const index = flow.findIndex(step => step.value === status);
  return index >= 0 ? index : 0;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return String(dateStr);
  }
}

function formatDateTime(date) {
  if (!date) return '—';
  try {
    return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch {
    return '—';
  }
}

function formatAddress(address) {
  if (!address || typeof address !== 'object') return null;
  return [address.address1 || address.addressLine1 || address.line1, address.address2 || address.addressLine2 || address.line2, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(', ') || null;
}

const ReviewRow = ({ label, value, colors }) => {
  if (value === undefined || value === null || value === '') return null;
  return (
    <View style={[styles.reviewRow, { borderBottomColor: colors.border }]}>
      <Text style={[styles.reviewLabel, { color: colors.subtle }]}>{label}</Text>
      <Text style={[styles.reviewValue, { color: colors.text }]}>{typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}</Text>
    </View>
  );
};

const ReviewModal = ({ visible, mode, company, notes, onNotesChange, onClose, onSubmit, submitting, onEdit, colors }) => {
  const rd = company?.registrationRequestData || {};
  const directors = Array.isArray(rd.directors) ? rd.directors.filter(item => item?.firstName || item?.lastName || item?.email) : [];
  const holdingCompanies = Array.isArray(rd.holdingCompanies) ? rd.holdingCompanies.filter(item => item?.name) : [];
  const contactName = rd.applicantName || [rd.representativeFirstName, rd.representativeLastName].filter(Boolean).join(' ');
  const isConfirm = mode === 'confirm';
  const title = isConfirm ? 'Confirm Company Details' : 'Approve Registration Details';
  const description = isConfirm
    ? 'Your registration is at Action Required. Please review the company information below and confirm whether everything is correct.'
    : `We have completed our internal review of ${company?.companyName || 'your company'}. Approving moves your registration to payment.`;
  const submitLabel = submitting ? (isConfirm ? 'Submitting…' : 'Approving…') : (isConfirm ? 'Confirm Details' : 'Approve & Proceed to Payment');
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.65)' }]}>
        <View style={[styles.modalCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <View style={styles.modalHeader}>
            <View style={[styles.modalIconBox, { backgroundColor: isConfirm ? 'rgba(245,158,11,0.15)' : 'rgba(236,72,153,0.15)' }]}>
              <FontAwesome name={isConfirm ? 'exclamation-circle' : 'clock-o'} size={20} color={isConfirm ? themePalette.hex_f59e0b : '#ec4899'} />
            </View>
            <View style={styles.modalHeaderText}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{title}</Text>
              <Text style={[styles.modalDesc, { color: colors.muted }]}>{description}</Text>
            </View>
          </View>
          <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                <Text style={[styles.reviewSectionTitle, { color: '#f0b94c' }]}>ENTITY DETAILS</Text>
            <ReviewRow label="Company Name" value={company?.companyName} colors={colors} />
            <ReviewRow label="Alternate Name" value={company?.alternateCompanyName} colors={colors} />
            <ReviewRow label="Company Type" value={company?.companyType} colors={colors} />
            <ReviewRow label="Country of Incorporation" value={company?.countryOfIncorporation} colors={colors} />
            <ReviewRow label="State of Registration" value={company?.stateOfRegistration} colors={colors} />
            <ReviewRow label="Website" value={company?.companyWebsite} colors={colors} />
            <ReviewRow label="Principal Activity" value={company?.principalActivity} colors={colors} />
            <ReviewRow label="Company Introduction" value={company?.companyIntroduction} colors={colors} />
            {(contactName || rd.representativeEmail || rd.representativePhone) && (
              <React.Fragment>
                <Text style={[styles.reviewSectionTitle, { color: '#f0b94c' }]}>APPLICANT INFORMATION</Text>
                <ReviewRow label="Applicant Type" value={rd.applicantType} colors={colors} />
                <ReviewRow label="Contact Name" value={contactName} colors={colors} />
                <ReviewRow label="Email" value={rd.representativeEmail} colors={colors} />
                <ReviewRow label="Phone" value={rd.representativePhone} colors={colors} />
              </React.Fragment>
            )}
            {directors.length > 0 && (
              <React.Fragment>
                <Text style={[styles.reviewSectionTitle, { color: '#f0b94c' }]}>DIRECTORS / SHAREHOLDERS ({directors.length})</Text>
                {directors.map((director, index) => (
                  <View key={index} style={[styles.reviewGroup, { borderColor: colors.border }]}>
                    <ReviewRow label="Name" value={[director.firstName, director.lastName].filter(Boolean).join(' ')} colors={colors} />
                    <ReviewRow label="Role(s)" value={Array.isArray(director.designation) ? director.designation.join(', ') : director.designation} colors={colors} />
                    <ReviewRow label="Email" value={director.email} colors={colors} />
                    <ReviewRow label="Phone" value={director.phone} colors={colors} />
                    <ReviewRow label="Ownership %" value={director.ownershipPercentage ? `${director.ownershipPercentage}%` : null} colors={colors} />
                  </View>
                ))}
              </React.Fragment>
            )}
            {holdingCompanies.length > 0 && (
              <React.Fragment>
                <Text style={[styles.reviewSectionTitle, { color: '#f0b94c' }]}>HOLDING COMPANIES</Text>
                {holdingCompanies.map((holding, index) => (
                  <View key={index} style={[styles.reviewGroup, { borderColor: colors.border }]}>
                    <ReviewRow label="Name" value={holding.name} colors={colors} />
                    <ReviewRow label="Country" value={holding.country} colors={colors} />
                    <ReviewRow label="Registration No." value={holding.registrationNumber} colors={colors} />
                    <ReviewRow label="Ownership %" value={holding.ownershipPercentage ? `${holding.ownershipPercentage}%` : null} colors={colors} />
                  </View>
                ))}
              </React.Fragment>
            )}
            <Text style={[styles.reviewSectionTitle, { color: '#f0b94c' }]}>ADDRESS & LOCAL REPRESENTATION</Text>
            <ReviewRow label="Has Local Address" value={company?.hasLocalAddress ?? rd.hasLocalAddress} colors={colors} />
            <ReviewRow label="Local Address" value={formatAddress(rd.localAddress)} colors={colors} />
            <ReviewRow label="Has Local Representative" value={company?.hasLocalRepresentative ?? rd.hasLocalRepresentative} colors={colors} />
            <ReviewRow label="Local Representative" value={[rd.localRepresentative?.firstName, rd.localRepresentative?.lastName].filter(Boolean).join(' ')} colors={colors} />
            <Text style={[styles.notesLabel, { color: colors.muted }]}>OPTIONAL NOTE FOR ADMIN</Text>
            <TextInput
              value={notes}
              onChangeText={onNotesChange}
              placeholder={isConfirm ? 'Add a note if anything still needs to be changed…' : "Add a note if you'd like…"}
              placeholderTextColor={colors.inputPlaceholder}
              multiline
              style={[styles.notesInput, { backgroundColor: colors.inputBackground ?? colors.surfaceAlt, borderColor: colors.inputBorder ?? colors.border, color: colors.text }]}
            />
          </ScrollView>
          <View style={styles.modalActions}>
            <TouchableOpacity style={[styles.modalButton, { borderColor: colors.border }]} disabled={submitting} onPress={onEdit}>
              <Text style={[styles.modalButtonText, { color: colors.text }]}>{isConfirm ? 'Edit Details' : "Something's Wrong"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modalButton, { borderColor: colors.border }]} disabled={submitting} onPress={onClose}>
              <Text style={[styles.modalButtonText, { color: colors.text }]}>Review Later</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modalButton, styles.submitButton, { backgroundColor: isConfirm ? '#6366f1' : '#ec4899' }]} disabled={submitting} onPress={onSubmit}>
              {submitting && <ActivityIndicator size="small" color={themePalette.hex_ffffff} />}
              <Text style={[styles.modalButtonText, { color: themePalette.hex_ffffff }]}>{submitLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const TimelineStep = ({ title, description, timeframe, status, colors }) => {
  const isCurrent = status === 'current';
  const isCompleted = status === 'completed';
  return (
    <View style={styles.stepContainer}>
      <View style={styles.timelineLeft}>
        <View style={[styles.timelineDot, { backgroundColor: isCurrent ? `${colors.primary}30` : isCompleted ? `${colors.primary}20` : colors.surface, borderColor: isCurrent || isCompleted ? colors.primary : colors.border }]}>
          {isCompleted && <FontAwesome name="check" size={8} color={colors.primary} />}
          {isCurrent && <View style={[styles.dotInner, { backgroundColor: colors.primary }]} />}
        </View>
        <View style={[styles.timelineLine, { backgroundColor: isCompleted ? colors.primary : colors.border }]} />
      </View>
      <View style={styles.stepContent}>
        <View style={styles.stepHeader}>
          <Text style={[styles.stepTitle, { color: isCurrent ? colors.primary : isCompleted ? colors.text : colors.subtle }]}>{title}</Text>
          <Text style={[styles.stepTime, { color: colors.muted }]}>{timeframe}</Text>
        </View>
        <Text style={[styles.stepDescription, { color: colors.muted }]}>{description}</Text>
      </View>
    </View>
  );
};

const PACKAGE_LABELS = {
  standard: 'Standard - 10–15 Days',
  express: 'Express - 5–15 Days',
  premium: 'Premium - 15–20 Days',
};
const PACKAGE_TIMES = {
  standard: ['• Normal Filing (1–3 days)', '• Standard EIN (10–15 days)'],
  express: ['• Priority Filing (12–24 hrs)', '• Express EIN (5–15 days)'],
  premium: ['• Premium Filing (6–12 hrs)', '• Premium EIN (10–12 days)'],
};

export default function RegistrationTrackingScreen({ onBackPress, onAddCompany, onEditPress, onContactSupport, onPayPress, onSetupPress, companyId, onRefreshCompanies }) {
  const safeAreaInsets = useSafeAreaInsets();
  const colors = useThemeColors();
  const isLight = colors.mode === 'light';
  const token = useAppSelector(state => state.auth.token);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [company, setCompany] = useState(null);
  const [onboarding, setOnboarding] = useState(null);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(20);
  const [isConnected, setIsConnected] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmingDetails, setConfirmingDetails] = useState(false);
  const [clientConfirmNotes, setClientConfirmNotes] = useState('');
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvingDetails, setApprovingDetails] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState('');
  const prevStatusRef = useRef('');

  const getHeaders = useCallback(() => (token ? { Authorization: `Bearer ${token}`, 'x-auth-token': token } : {}), [token]);

  const fetchCompanyDetails = useCallback(async (showRefreshToast = false, isSilentRefresh = false) => {
    if (!companyId) {
      setError('No Company Registered Yet');
      setLoading(false);
      return;
    }
    try {
      if (showRefreshToast) setRefreshing(true);
      else if (!isSilentRefresh) setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/api/companies/${companyId}`, { headers: getHeaders(), timeout: 8000 });
      setCompany(response.data.data || response.data.company || response.data);
      setError(null);
      setLastUpdated(new Date());
      try {
        const setup = await axios.get(`${API_BASE_URL}/api/onboarding/${companyId}`, { headers: getHeaders(), timeout: 8000 });
        setOnboarding(setup.data?.data || null);
      } catch {
        setOnboarding(null);
      }
      if (showRefreshToast) Toast.show({ type: 'success', text1: 'Status refreshed' });
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to load registration details.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [companyId, getHeaders]);

  useEffect(() => {
    fetchCompanyDetails();
  }, [fetchCompanyDetails]);

  useEffect(() => {
    if (!companyId || !token) return undefined;
    let socket;
    try {
      socket = io(SOCKET_URL, {
        autoConnect: false,
        transports: ['websocket'],
        auth: { client: true },
        extraHeaders: { Cookie: `clientToken=${token}` },
      });
      const handleConnect = () => {
        setIsConnected(true);
        socket.emit('join:company', String(companyId));
      };
      const handleDisconnect = () => setIsConnected(false);
      const handleStatusUpdate = data => {
        if (String(data?.companyId) !== String(companyId)) return;
        setCompany(previous => previous ? {
          ...previous,
          registrationStatus: data.status || previous.registrationStatus,
          statusUpdates: [...(previous.statusUpdates || []), { status: data.status, message: data.message, updatedAt: new Date().toISOString() }],
        } : previous);
        setLastUpdated(new Date());
        if (data.message) Toast.show({ type: 'info', text1: `Update: ${data.message}`, text2: data.status ? String(data.status).replace(/_/g, ' ') : '' });
      };
      socket.on('connect', handleConnect);
      socket.on('company:status:updated', handleStatusUpdate);
      socket.on('disconnect', handleDisconnect);
      socket.on('connect_error', handleDisconnect);
      socket.connect();
      return () => {
        socket.off('connect', handleConnect);
        socket.off('company:status:updated', handleStatusUpdate);
        socket.off('disconnect', handleDisconnect);
        socket.off('connect_error', handleDisconnect);
        socket.disconnect();
      };
    } catch {
      return undefined;
    }
  }, [companyId, token]);

  useEffect(() => {
    if (!autoRefresh || !companyId) return undefined;
    const timer = setInterval(() => fetchCompanyDetails(false, true), refreshInterval * 1000);
    return () => clearInterval(timer);
  }, [autoRefresh, refreshInterval, companyId, fetchCompanyDetails]);

  const rawStatus = company?.registrationStatus || 'pending';
  const selectedPkg = company?.selectedPackage || 'standard';
  const flow = getStatusFlow(selectedPkg, company?.countryOfIncorporation);
  const flowStatus = normalizeFlowStatus(rawStatus);
  const statusConfig = getStatusConfig(flowStatus, flow);
  const statusIdx = getStatusIndex(flowStatus, flow);
  const progress = statusConfig.progress;
  const isRejected = flowStatus === 'rejected';
  const canEdit = EDITABLE_STATUSES.has(flowStatus);
  const needsApproval = flowStatus === 'awaiting_client_approval' && !company?.clientApproval?.approved;
  const isPaymentPending = flowStatus === 'payment_pending';
  const nextStep = flow[statusIdx + 1];
  const pkgLabel = PACKAGE_LABELS[selectedPkg] || PACKAGE_LABELS.standard;
  const pkgTimes = PACKAGE_TIMES[selectedPkg] || PACKAGE_TIMES.standard;

  useEffect(() => {
    if (!company) return;
    const currentStatus = String(company.registrationStatus || 'pending');
    if (prevStatusRef.current && prevStatusRef.current !== currentStatus) {
      Toast.show({
        type: 'success',
        text1: 'Status Updated',
        text2: `Registration is now: ${currentStatus.replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase())}`,
      });
    }
    prevStatusRef.current = currentStatus;
  }, [company]);

  useEffect(() => {
    if (flowStatus === 'action_required' && !company?.clientConfirmation?.confirmed) setShowConfirmModal(true);
    else setShowConfirmModal(false);
  }, [flowStatus, company?.clientConfirmation?.confirmed]);

  const openEdit = useCallback(() => {
    setShowConfirmModal(false);
    setShowApprovalModal(false);
    onEditPress?.();
  }, [onEditPress]);

  const handleClientConfirmation = useCallback(async () => {
    if (!companyId) return;
    try {
      setConfirmingDetails(true);
      const response = await axios.patch(`${API_BASE_URL}/api/companies/${companyId}/client-confirmation`, { notes: clientConfirmNotes }, { headers: getHeaders() });
      setCompany(response.data.data || response.data);
      setLastUpdated(new Date());
      setShowConfirmModal(false);
      setClientConfirmNotes('');
      Toast.show({ type: 'success', text1: 'Details confirmed and sent to admin' });
    } catch (e) {
      Toast.show({ type: 'error', text1: e?.response?.data?.message || 'Failed to submit confirmation' });
    } finally {
      setConfirmingDetails(false);
    }
  }, [companyId, clientConfirmNotes, getHeaders]);

  const handleClientApproval = useCallback(async () => {
    if (!companyId) return;
    try {
      setApprovingDetails(true);
      const response = await axios.patch(`${API_BASE_URL}/api/companies/${companyId}/client-approval`, { notes: approvalNotes }, { headers: getHeaders() });
      setCompany(response.data.data || response.data);
      setLastUpdated(new Date());
      setShowApprovalModal(false);
      setApprovalNotes('');
      Toast.show({ type: 'success', text1: 'Approved — moving to payment' });
      if (response.data.redirectToInvoice) onPayPress?.();
    } catch (e) {
      Toast.show({ type: 'error', text1: e?.response?.data?.message || 'Failed to submit approval' });
    } finally {
      setApprovingDetails(false);
    }
  }, [companyId, approvalNotes, getHeaders, onPayPress]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchCompanyDetails(true);
    onRefreshCompanies?.();
  }, [fetchCompanyDetails, onRefreshCompanies]);

  const cycleInterval = () => {
    const nextIndex = (REFRESH_INTERVALS.indexOf(refreshInterval) + 1) % REFRESH_INTERVALS.length;
    setRefreshInterval(REFRESH_INTERVALS[nextIndex]);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { borderBottomColor: colors.border, paddingTop: safeAreaInsets.top }]}>
          <BackButton onPress={onBackPress} />
          <Text style={[styles.headerTitle, { color: colors.text }]}>Registration Tracking</Text>
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.muted }]}>Loading registration…</Text>
        </View>
      </View>
    );
  }

  if (error || !company) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { borderBottomColor: colors.border, paddingTop: safeAreaInsets.top }]}>
          <BackButton onPress={onBackPress} />
          <Text style={[styles.headerTitle, { color: colors.text }]}>Registration Tracking</Text>
        </View>
        <View style={styles.centered}>
          <FontAwesome name="exclamation-circle" size={40} color={colors.danger} />
          <Text style={[styles.errorText, { color: colors.text }]}>{error || 'Registration not found.'}</Text>
          <TouchableOpacity style={[styles.retryButton, { backgroundColor: colors.primary }]} onPress={() => fetchCompanyDetails()}>
            <Text style={[styles.retryText, { color: colors.primaryTextOnSurfaceText }]}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const getStepStatus = index => {
    if (index < statusIdx) return 'completed';
    if (index === statusIdx) return 'current';
    return 'pending';
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { borderBottomColor: colors.border, paddingTop: safeAreaInsets.top }]}>
        <BackButton onPress={onBackPress} />
        <Text style={[styles.headerTitle, { color: colors.text }]}>Registration Tracking</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerActionBtn} disabled={refreshing} onPress={() => fetchCompanyDetails(true)}>
            <FontAwesome name="refresh" size={16} color={colors.primary} />
          </TouchableOpacity>
          {onAddCompany && (
            <TouchableOpacity style={[styles.addCompanyBtn, { backgroundColor: colors.primary }]} onPress={onAddCompany}>
              <FontAwesome name="plus" color={colors.primaryText} size={16} />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scrollContent, { paddingBottom: safeAreaInsets.bottom + 24 }]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
        <View style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
          <View style={styles.headerRow}>
            <View style={[styles.iconContainer, { backgroundColor: colors.surfaceAlt }]}>
              <FontAwesome name="file-text-o" color={colors.primary} size={24} />
            </View>
            <View style={styles.headerTextContainer}>
              <View style={styles.badgeRow}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{statusConfig.label}</Text>
                <View style={[styles.badge, { backgroundColor: `${colors.primary}20`, borderColor: colors.primary }]}>
                  <Text style={[styles.badgeText, { color: colors.primaryTextOnSurface }]}>{progress}%</Text>
                </View>
              </View>
              <Text style={[styles.cardSubtitle, { color: colors.muted }]}>{statusConfig.desc}</Text>
            </View>
          </View>
          <View style={[styles.progressBarBg, { backgroundColor: colors.border }]}>
            <View style={[styles.progressBarFill, { backgroundColor: colors.primary, width: `${progress}%` }]} />
          </View>
          <Text style={[styles.progressText, { color: colors.subtle }]}>Overall Progress: {progress}%</Text>
          {nextStep && !isRejected && (
            <Text style={[styles.nextStepText, { color: colors.text }]}>
              <Text style={{ fontWeight: '600', color: colors.muted }}>Next: </Text>
              {nextStep.label} ({nextStep.timing})
            </Text>
          )}
          <View style={styles.liveRow}>
            <TouchableOpacity style={styles.liveButton} onPress={() => setAutoRefresh(value => !value)}>
              <FontAwesome name={autoRefresh ? 'dot-circle-o' : 'circle-o'} size={12} color={autoRefresh && isConnected ? themePalette.hex_22c55e : colors.muted} />
              <Text style={[styles.liveText, { color: colors.muted }]}>{autoRefresh ? `Live ${refreshInterval}s` : 'Live off'}</Text>
            </TouchableOpacity>
            {autoRefresh && (
              <TouchableOpacity style={styles.liveButton} onPress={cycleInterval}>
                <Text style={[styles.liveText, { color: colors.muted }]}>Change</Text>
              </TouchableOpacity>
            )}
            <Text style={[styles.lastUpdatedText, { color: colors.muted }]}>Updated {formatDateTime(lastUpdated)}</Text>
          </View>
          {canEdit && (
            <TouchableOpacity style={[styles.editIconBtn, { backgroundColor: colors.primary, alignSelf: 'flex-end' }]} onPress={openEdit}>
              <FontAwesome name="pencil" size={16} color={colors.primaryText} />
            </TouchableOpacity>
          )}
        </View>

        {isRejected && (
          <View style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: themePalette.hex_ef4444 }]}>
            <Text style={[styles.rejectTitle, { color: themePalette.hex_ef4444 }]}>Application Rejected</Text>
            <Text style={[styles.rejectDesc, { color: colors.muted }]}>{company.rejectionReason || statusConfig.desc}</Text>
            <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.primary }]} onPress={openEdit}>
              <Text style={[styles.actionButtonText, { color: colors.primaryTextOnSurfaceText }]}>Edit & Resubmit</Text>
            </TouchableOpacity>
          </View>
        )}

        {onboarding?.paid && !onboarding?.submitted && onSetupPress && (
          <TouchableOpacity style={[styles.bannerCard, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]} onPress={onSetupPress}>
            <View>
              <Text style={[styles.bannerTitle, { color: colors.text }]}>Complete your setup</Text>
              <Text style={[styles.bannerDesc, { color: colors.muted }]}>Payment received — finish onboarding to continue.</Text>
            </View>
            <FontAwesome name="arrow-right" size={16} color={colors.primary} />
          </TouchableOpacity>
        )}

        {isPaymentPending && (
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: isLight ? colors.bottomButtonBackground : colors.primary }]} onPress={onPayPress}>
            <FontAwesome name="credit-card" size={16} color={isLight ? colors.buttonText : colors.primaryText} />
            <Text style={[styles.actionButtonText, { color: isLight ? colors.buttonText : colors.primaryText }]}>Pay now to continue registration</Text>
          </TouchableOpacity>
        )}

        {needsApproval && (
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#ec4899' }]} onPress={() => setShowApprovalModal(true)}>
            <FontAwesome name="check-circle" size={16} color={themePalette.hex_ffffff} />
            <Text style={[styles.actionButtonText, { color: themePalette.hex_ffffff }]}>Review & Approve Details</Text>
          </TouchableOpacity>
        )}

        <View style={styles.metaContainer}>
          <View style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border, flex: 1, marginBottom: 12 }]}>
            <Text style={[styles.sectionLabel, { color: colors.subtle }]}>Selected Package</Text>
            <View style={styles.packageHeader}>
              <Text style={[styles.packageMainText, { color: colors.text }]}>{selectedPkg.charAt(0).toUpperCase() + selectedPkg.slice(1)}</Text>
              <View style={[styles.timeBadge, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[styles.timeBadgeText, { color: colors.subtle }]}>{pkgLabel.split(' - ')[1] || ''}</Text>
              </View>
            </View>
            {pkgTimes.map((time, index) => (<Text key={index} style={[styles.metaDetailText, { color: colors.muted }]}>{time}</Text>))}
          </View>

          <View style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
            <Text style={[styles.sectionLabel, { color: colors.subtle }]}>Company Details</Text>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.subtle }]}>COMPANY NAME</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{company.companyName || '—'}</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.subtle }]}>TYPE</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{company.companyType || company.entityType || '—'}</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.subtle }]}>JURISDICTION</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{company.countryOfIncorporation || '—'}</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.subtle }]}>STATE</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{getStateData(company.stateOfRegistration)?.name || company.stateOfRegistration || '—'}</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.subtle }]}>SUBMITTED ON</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{formatDate(company.submittedAt || company.createdAt)}</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.subtle }]}>APPLICATION ID</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{company._id || '—'}</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.subtle }]}>STATUS UPDATES</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{company.statusUpdates?.length || company.statusHistory?.length || 0}</Text>
            </View>
          </View>
        </View>

        {!isRejected && (
          <View style={[styles.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
            <View style={styles.packageHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Registration Process</Text>
              <View style={[styles.timeBadge, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[styles.timeBadgeText, { color: colors.subtle }]}>{pkgLabel}</Text>
              </View>
            </View>
            <Text style={[styles.cardSubtitle, { color: colors.muted, marginBottom: 20 }]}>
              {selectedPkg === 'standard' && 'Standard filing with regular processing times.'}
              {selectedPkg === 'express' && 'Priority filing with faster processing.'}
              {selectedPkg === 'premium' && 'Premium filing with dedicated specialist.'}
            </Text>
            {flow.map((step, index) => (
              <TimelineStep key={step.value} title={step.label} description={step.desc} timeframe={step.timing} status={getStepStatus(index)} colors={colors} />
            ))}
          </View>
        )}

        <View style={[styles.helpCard, { backgroundColor: colors.mode === 'dark' ? colors.cardElevated : colors.primary }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <FontAwesome name="question-circle" color={colors.mode === 'dark' ? colors.accent : colors.primaryText} size={20} style={{ marginRight: 8 }} />
            <Text style={[styles.helpTitle, { color: colors.mode === 'dark' ? colors.text : colors.primaryText }]}>Need Help?</Text>
          </View>
          <Text style={[styles.helpSubtitle, { color: colors.mode === 'dark' ? colors.muted : colors.primaryText }]}>Have questions? Our support team is ready.</Text>
          <TouchableOpacity style={[styles.helpButton, { backgroundColor: colors.buttonBackground }]} onPress={onContactSupport}>
            <Text style={[styles.helpButtonText, { color: colors.buttonText }]}>Contact Support</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <ReviewModal
        visible={showConfirmModal}
        mode="confirm"
        company={company}
        notes={clientConfirmNotes}
        onNotesChange={setClientConfirmNotes}
        onClose={() => setShowConfirmModal(false)}
        onSubmit={handleClientConfirmation}
        submitting={confirmingDetails}
        onEdit={openEdit}
        colors={colors}
      />
      <ReviewModal
        visible={showApprovalModal}
        mode="approval"
        company={company}
        notes={approvalNotes}
        onNotesChange={setApprovalNotes}
        onClose={() => setShowApprovalModal(false)}
        onSubmit={handleClientApproval}
        submitting={approvingDetails}
        onEdit={openEdit}
        colors={colors}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: s(16),
    paddingBottom: 12,
    gap: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: font.heading,
    fontWeight: '600',
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCompanyBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    fontSize: font.md,
    marginTop: 12,
  },
  errorText: {
    fontSize: font.lg,
    marginTop: 12,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: s(24),
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    fontSize: font.md,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    padding: 10,
    borderRadius: 12,
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: font.xxl,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  cardSubtitle: {
    fontSize: font.md,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: s(8),
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: font.sm,
    fontWeight: '600',
  },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    marginVertical: 12,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: font.sm,
    textAlign: 'right',
    marginBottom: 8,
  },
  nextStepText: {
    fontSize: font.md,
    marginBottom: 16,
    flex: 1,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  liveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveText: {
    fontSize: font.sm,
  },
  lastUpdatedText: {
    fontSize: font.sm,
    marginLeft: 'auto',
  },
  editIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectTitle: {
    fontSize: font.xl,
    fontWeight: '700',
  },
  rejectDesc: {
    fontSize: font.md,
    marginTop: 6,
    marginBottom: 16,
  },
  bannerCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: s(14),
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerTitle: {
    fontSize: font.lg,
    fontWeight: '700',
  },
  bannerDesc: {
    fontSize: font.sm,
    marginTop: 2,
  },
  actionButton: {
    borderRadius: 12,
    paddingVertical: s(13),
    paddingHorizontal: s(16),
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  actionButtonText: {
    fontSize: font.md,
    fontWeight: '700',
  },
  metaContainer: {
    marginBottom: 4,
  },
  sectionLabel: {
    fontSize: font.sm,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: font.xxl,
    fontWeight: '700',
  },
  packageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  packageMainText: {
    fontSize: font.heading,
    fontWeight: '700',
  },
  timeBadge: {
    paddingHorizontal: s(10),
    paddingVertical: 4,
    borderRadius: 20,
  },
  timeBadgeText: {
    fontSize: font.sm,
    fontWeight: '600',
  },
  metaDetailText: {
    fontSize: font.md,
    marginVertical: 2,
  },
  detailRow: {
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  detailLabel: {
    fontSize: font.sm,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: font.lg,
    fontWeight: '500',
    marginTop: 2,
  },
  stepContainer: {
    flexDirection: 'row',
    minHeight: 70,
  },
  timelineLeft: {
    alignItems: 'center',
    marginRight: 12,
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  dotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    marginVertical: 4,
  },
  stepContent: {
    flex: 1,
    paddingBottom: 16,
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepTitle: {
    fontSize: font.lg,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  stepTime: {
    fontSize: font.base,
  },
  stepDescription: {
    fontSize: font.base,
    marginTop: 4,
  },
  helpCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  helpTitle: {
    fontSize: font.xxl,
    fontWeight: '700',
  },
  helpSubtitle: {
    fontSize: font.md,
    marginBottom: 16,
  },
  helpButton: {
    paddingVertical: 12,
    borderRadius: 24,
    alignItems: 'center',
  },
  helpButtonText: {
    fontSize: font.lg,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxHeight: '88%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  modalIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalTitle: {
    fontSize: font.xl,
    fontWeight: '700',
  },
  modalDesc: {
    fontSize: font.bodySmall,
    marginTop: 4,
    lineHeight: 18,
  },
  modalScroll: {
    maxHeight: 420,
  },
  reviewSectionTitle: {
    fontSize: font.sm,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 6,
  },
  reviewGroup: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 12,
  },
  reviewLabel: {
    fontSize: font.sm,
    fontWeight: '600',
    flex: 1,
  },
  reviewValue: {
    fontSize: font.sm,
    flex: 2,
    textAlign: 'right',
  },
  notesLabel: {
    fontSize: font.sm,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 6,
  },
  notesInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 72,
    textAlignVertical: 'top',
    fontSize: font.base,
  },
  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 14,
  },
  modalButton: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: s(12),
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  submitButton: {
    borderWidth: 0,
  },
  modalButtonText: {
    fontSize: font.sm,
    fontWeight: '700',
  },
});
