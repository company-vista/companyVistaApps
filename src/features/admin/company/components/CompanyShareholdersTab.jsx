import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { setAuthSession } from '../../../../store/slices/authSlice';
import { useThemeColors } from '../../../../theme/colors';
import { font } from '../../../../theme/typography';
import { s } from '../../../../theme/responsive';
import { makeStyles } from './companyDetailsStyles';
import {
  addCompanyShareholder,
  searchClientsForShareholder,
  triggerShareholderAiCall,
  updateShareholderPercentage,
} from '../api/companyApi';
import { impersonateAdminClient } from '../../clients/api/adminClientsApi';
import {
  getShareholderClient,
  getShareholderEmail,
  getShareholderId,
  getShareholderName,
  getShareholderPhone,
  getStakeholderLabels,
} from '../utils/companyDetails';

const getClientLabel = client =>
  [client?.firstName, client?.lastName].filter(Boolean).join(' ') ||
  client?.companyName ||
  client?.email ||
  'Unnamed Client';

const getShareholderAddress = shareholder => {
  const address = getShareholderClient(shareholder)?.address;
  return [
    address?.addressLine1,
    address?.city,
    address?.state,
    address?.postalCode,
    address?.country,
  ]
    .filter(Boolean)
    .join(', ');
};

const CompanyShareholdersTab = ({ company, onRefresh }) => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const ui = useMemo(
    () =>
      StyleSheet.create({
        headerRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        },
        headerTitle: {
          fontSize: font.lg,
          fontWeight: '700',
          color: colors.text,
        },
        addButton: {
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: 8,
          paddingHorizontal: 10,
          paddingVertical: 7,
          backgroundColor: colors.accentSoft,
        },
        addButtonText: {
          marginLeft: 4,
          fontSize: font.sm,
          fontWeight: '700',
          color: colors.accent,
        },
        ownershipRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        },
        editPercentButton: {
          paddingHorizontal: 6,
          paddingVertical: 3,
          borderRadius: 6,
          backgroundColor: colors.accentSoft,
        },
        editPercentText: {
          fontSize: font.xs,
          fontWeight: '700',
          color: colors.accent,
        },
        linkText: {
          color: colors.accent,
        },
        contactRow: {
          marginTop: 6,
          gap: 6,
        },
        phoneActions: {
          flexDirection: 'row',
          gap: 6,
        },
        phoneActionButton: {
          flex: 1,
          alignItems: 'center',
          paddingVertical: 5,
          borderRadius: 7,
          backgroundColor: colors.accentSoft,
        },
        whatsappButton: {
          backgroundColor: colors.successSoft || colors.accentSoft,
        },
        phoneActionText: {
          fontSize: font.xs,
          fontWeight: '700',
          color: colors.accent,
        },
        impersonateButton: {
          marginTop: 10,
          alignItems: 'center',
          paddingVertical: 7,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: colors.accent,
        },
        impersonateText: {
          fontSize: font.sm,
          fontWeight: '700',
          color: colors.accent,
        },
        profileHint: {
          marginTop: 8,
          paddingTop: 8,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          fontSize: font.xs,
          fontWeight: '600',
          color: colors.accent,
        },
        summaryRow: {
          flexDirection: 'row',
          gap: 8,
          marginBottom: 12,
        },
        summaryCard: {
          flex: 1,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          paddingVertical: 10,
          paddingHorizontal: 8,
          alignItems: 'center',
        },
        summaryLabel: {
          fontSize: font.xs,
          color: colors.muted,
          textAlign: 'center',
        },
        summaryValue: {
          marginTop: 4,
          fontSize: font.base,
          fontWeight: '700',
          color: colors.text,
        },
        modalOverlay: {
          flex: 1,
          justifyContent: 'center',
          padding: s(16),
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
        },
        modalCard: {
          maxHeight: '85%',
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
        },
        modalHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: s(16),
          paddingVertical: s(12),
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        modalTitle: {
          fontSize: font.lg,
          fontWeight: '700',
          color: colors.text,
        },
        modalBody: {
          paddingHorizontal: s(16),
          paddingVertical: s(12),
        },
        fieldLabel: {
          marginBottom: 6,
          fontSize: font.sm,
          fontWeight: '700',
          color: colors.text,
        },
        spacedLabel: {
          marginTop: 14,
        },
        searchBox: {
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: 9,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.sheet,
          paddingHorizontal: s(10),
          height: 42,
        },
        searchInput: {
          flex: 1,
          marginLeft: 8,
          fontSize: font.base,
          color: colors.text,
        },
        input: {
          borderRadius: 9,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.sheet,
          paddingHorizontal: s(10),
          height: 42,
          fontSize: font.base,
          color: colors.text,
        },
        resultItem: {
          paddingHorizontal: s(10),
          paddingVertical: 9,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        resultName: {
          fontSize: font.base,
          fontWeight: '600',
          color: colors.text,
        },
        resultEmail: {
          marginTop: 2,
          fontSize: font.small,
          color: colors.muted,
        },
        selectedRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 8,
          paddingHorizontal: s(10),
          paddingVertical: 9,
          borderRadius: 9,
          backgroundColor: colors.accentSoft,
        },
        selectedText: {
          flex: 1,
          fontSize: font.base,
          fontWeight: '600',
          color: colors.accent,
        },
        changeText: {
          marginLeft: 8,
          fontSize: font.small,
          fontWeight: '700',
          color: colors.accent,
        },
        designationRow: {
          flexDirection: 'row',
          gap: 8,
        },
        designationButton: {
          flex: 1,
          alignItems: 'center',
          paddingVertical: 9,
          borderRadius: 9,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.sheet,
        },
        designationButtonActive: {
          borderColor: colors.accent,
          backgroundColor: colors.accentSoft,
        },
        designationText: {
          fontSize: font.small,
          fontWeight: '600',
          color: colors.muted,
        },
        designationTextActive: {
          color: colors.accent,
        },
        errorText: {
          marginTop: 10,
          fontSize: font.small,
          color: colors.danger,
        },
        modalFooter: {
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: s(16),
          paddingVertical: s(12),
          borderTopWidth: 1,
          borderTopColor: colors.border,
        },
        footerButton: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          height: 40,
          borderRadius: 9,
          borderWidth: 1,
          borderColor: colors.border,
        },
        submitButton: {
          borderColor: colors.accent,
          backgroundColor: colors.accent,
        },
        footerButtonText: {
          fontSize: font.sm,
          fontWeight: '700',
          color: colors.text,
        },
        submitButtonText: {
          color: colors.surface,
        },
      }),
    [colors],
  );
  const token = useAppSelector(state => state.auth.token);
  const adminUser = useAppSelector(state => state.auth.user);
  const hasCompletedPayment = useAppSelector(
    state => state.auth.hasCompletedPayment,
  );
  const shareholders = company?.shareholders || [];
  const labels = getStakeholderLabels(company);
  const isLlc = String(company?.companyType || '').trim().toUpperCase() === 'LLC';
  const companyId = company?._id || company?.id;

  const usedShares = shareholders.reduce((total, shareholder) => {
    const value = Number(shareholder?.sharePercentage);
    return Number.isFinite(value) ? total + value : total;
  }, 0);
  const sharesLeft = Math.max(100 - usedShares, 0);
  const overAllocation = Math.max(usedShares - 100, 0);

  const [modalVisible, setModalVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [designation, setDesignation] = useState(labels.singular);
  const [sharePercentage, setSharePercentage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState('');
  const [savingPercentage, setSavingPercentage] = useState(false);
  const [aiCallingIndex, setAiCallingIndex] = useState(null);
  const [impersonatingIndex, setImpersonatingIndex] = useState(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (selectedClient || trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return undefined;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const list = await searchClientsForShareholder({ token, query: trimmed });
        if (!cancelled) setResults(Array.isArray(list) ? list.slice(0, 8) : []);
      } catch (searchError) {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, selectedClient, token]);

  const openModal = () => {
    setQuery('');
    setResults([]);
    setSelectedClient(null);
    setDesignation(labels.singular);
    setSharePercentage('');
    setError('');
    setModalVisible(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalVisible(false);
  };

  const handleAdd = async () => {
    const clientId = selectedClient?._id || selectedClient?.id;
    if (!clientId) {
      setError('Please select a client.');
      return;
    }
    const percentage = Number(sharePercentage);
    if (
      !sharePercentage.trim() ||
      !Number.isFinite(percentage) ||
      percentage < 0 ||
      percentage > 100
    ) {
      setError(`${labels.ownership} must be between 0 and 100.`);
      return;
    }
    if (percentage > sharesLeft + 0.0001) {
      setError(
        `Allocation exceeds remaining percentage. ${labels.left}: ${sharesLeft.toFixed(2)}%.`,
      );
      return;
    }

    setSaving(true);
    setError('');
    try {
      await addCompanyShareholder({
        token,
        companyId,
        payload: {
          shareholderId: clientId,
          sharePercentage: percentage,
          designation,
        },
      });
      setModalVisible(false);
      if (onRefresh) await onRefresh();
    } catch (addError) {
      setError(
        addError?.message || `Failed to add ${labels.singular.toLowerCase()}. Please try again.`,
      );
    } finally {
      setSaving(false);
    }
  };

  const openLink = async (url, failureMessage) => {
    try {
      await Linking.openURL(url);
    } catch {
      Toast.show({ type: 'error', text1: failureMessage });
    }
  };

  const openEditModal = (index, shareholder) => {
    setEditing({ index, shareholder });
    setEditValue(String(shareholder.sharePercentage ?? ''));
    setEditError('');
  };

  const closeEditModal = () => {
    if (savingPercentage) return;
    setEditing(null);
    setEditError('');
  };

  const handleSavePercentage = async () => {
    if (!editing) return;
    const shareholderId = getShareholderId(editing.shareholder);
    if (!shareholderId) {
      setEditError(`Unable to identify this ${labels.singular.toLowerCase()}.`);
      return;
    }
    const percentage = Number(editValue);
    const current = Number(editing.shareholder?.sharePercentage) || 0;
    const otherUsed = Math.max(usedShares - current, 0);
    if (
      !editValue.trim() ||
      !Number.isFinite(percentage) ||
      percentage < 0 ||
      percentage > 100
    ) {
      setEditError(`${labels.ownership} must be between 0 and 100.`);
      return;
    }
    if (percentage + otherUsed > 100.0001) {
      setEditError(
        `Allocation exceeds remaining percentage. ${labels.left}: ${Math.max(100 - otherUsed, 0).toFixed(2)}%.`,
      );
      return;
    }

    setSavingPercentage(true);
    setEditError('');
    try {
      await updateShareholderPercentage({
        token,
        companyId,
        shareholderId,
        sharePercentage: percentage,
      });
      setEditing(null);
      Toast.show({ type: 'success', text1: `${labels.ownership} updated` });
      if (onRefresh) await onRefresh();
    } catch (actionError) {
      setEditError(
        actionError?.message || `Failed to update ${labels.ownership.toLowerCase()}.`,
      );
    } finally {
      setSavingPercentage(false);
    }
  };

  const handleWhatsapp = shareholder => {
    const phone = getShareholderPhone(shareholder).replace(/\D/g, '');
    if (!phone) {
      Toast.show({ type: 'error', text1: 'Phone number unavailable' });
      return;
    }
    openLink(`https://wa.me/${phone}`, 'Unable to open WhatsApp');
  };

  const handleAiCall = (index, shareholder) => {
    const shareholderId = getShareholderId(shareholder);
    if (!shareholderId) {
      Toast.show({
        type: 'error',
        text1: `Unable to identify this ${labels.singular.toLowerCase()}.`,
      });
      return;
    }
    Alert.alert(
      'AI Call',
      `Place an AI call to ${getShareholderName(shareholder)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call',
          onPress: async () => {
            setAiCallingIndex(index);
            try {
              const result = await triggerShareholderAiCall({
                token,
                companyId,
                shareholderId,
              });
              Toast.show({
                type: 'success',
                text1: result?.message || 'AI call started',
              });
            } catch (actionError) {
              Toast.show({
                type: 'error',
                text1: 'Failed to start AI call',
                text2: actionError?.message,
              });
            } finally {
              setAiCallingIndex(null);
            }
          },
        },
      ],
    );
  };

  const handleImpersonate = async (index, shareholder) => {
    const id = getShareholderId(shareholder);
    if (!id || impersonatingIndex !== null) return;
    setImpersonatingIndex(index);
    try {
      const session = await impersonateAdminClient({ token, id });
      await AsyncStorage.setItem(
        'vista.adminBackup',
        JSON.stringify({ user: adminUser, token, hasCompletedPayment }),
      );
      await AsyncStorage.setItem(
        'vista.impersonation',
        JSON.stringify({
          adminName:
            adminUser?.name ||
            `${adminUser?.firstName || ''} ${adminUser?.lastName || ''}`.trim() ||
            'Admin',
        }),
      );
      dispatch(
        setAuthSession({
          user: { ...session.client, role: 'client' },
          token: session.token,
        }),
      );
      Toast.show({ type: 'success', text1: 'Logged in as client' });
    } catch (actionError) {
      Toast.show({
        type: 'error',
        text1: 'Failed to start impersonation session',
        text2: actionError?.message,
      });
    } finally {
      setImpersonatingIndex(null);
    }
  };

  const handleViewProfile = shareholder => {
    const client = getShareholderClient(shareholder);
    if (!client?._id || !client?.email) {
      Toast.show({ type: 'error', text1: 'Client profile unavailable' });
      return;
    }
    navigation.navigate('AdminClientDetails', { clientId: client._id });
  };

  return (
    <View>
      <View style={ui.headerRow}>
        <Text style={ui.headerTitle}>{labels.plural}</Text>
        <TouchableOpacity
          style={ui.addButton}
          onPress={openModal}
          disabled={saving}>
          <Ionicons name="add" size={15} color={colors.accent} />
          <Text style={ui.addButtonText}>Add {labels.singular}</Text>
        </TouchableOpacity>
      </View>

      <View style={ui.summaryRow}>
        <View style={ui.summaryCard}>
          <Text style={ui.summaryLabel}>{labels.used}</Text>
          <Text style={ui.summaryValue}>{usedShares.toFixed(2)}%</Text>
        </View>
        <View style={ui.summaryCard}>
          <Text style={ui.summaryLabel}>{labels.left}</Text>
          <Text style={ui.summaryValue}>{sharesLeft.toFixed(2)}%</Text>
        </View>
        <View style={ui.summaryCard}>
          <Text style={ui.summaryLabel}>Over Allocation</Text>
          <Text style={ui.summaryValue}>{overAllocation.toFixed(2)}%</Text>
        </View>
      </View>

      {!shareholders.length ? (
        <View style={styles.emptyBox}>
          <Ionicons name="people-outline" size={32} color={colors.subtle} />
          <Text style={styles.emptyText}>
            No {labels.plural.toLowerCase()} added yet
          </Text>
        </View>
      ) : (
        shareholders.map((shareholder, index) => {
          const client = getShareholderClient(shareholder);
          const name = getShareholderName(shareholder);
          const email = getShareholderEmail(shareholder);
          const phone = getShareholderPhone(shareholder);
          const address = getShareholderAddress(shareholder);
          const rawDesignation = shareholder.designation || labels.singular;
          const displayDesignation =
            isLlc && rawDesignation === 'Shareholder'
              ? labels.singular
              : rawDesignation;
          const canViewProfile = Boolean(client?._id && client?.email);
          const percentage = Number(shareholder.sharePercentage || 0);
          return (
            <View
              key={getShareholderId(shareholder) || index}
              style={styles.shareholderCard}>
              <Pressable
                style={styles.shareholderTopRow}
                onPress={() => handleViewProfile(shareholder)}>
                <View style={styles.shareholderAvatar}>
                  <Text style={styles.shareholderAvatarText}>
                    {(name[0] || '?').toUpperCase()}
                  </Text>
                </View>
                <View style={styles.shareholderTextWrap}>
                  <Text style={styles.shareholderName} numberOfLines={1}>
                    {name}
                  </Text>
                  <Text style={styles.shareholderDesignation}>
                    {displayDesignation}
                  </Text>
                </View>
                <View style={styles.sharePill}>
                  <Text style={styles.sharePillText}>{percentage}%</Text>
                </View>
              </Pressable>

              <View style={ui.ownershipRow}>
                <Text style={styles.ownershipText}>
                  {labels.ownership}: {percentage}%
                </Text>
                <TouchableOpacity
                  style={ui.editPercentButton}
                  onPress={() => openEditModal(index, shareholder)}>
                  <Text style={ui.editPercentText}>Edit %</Text>
                </TouchableOpacity>
              </View>

              {email ? (
                <Pressable
                  style={ui.contactRow}
                  onPress={() => openLink(`mailto:${email}`, 'Unable to open email app')}>
                  <Text style={[styles.shareholderMeta, ui.linkText]}>
                    {email}
                  </Text>
                </Pressable>
              ) : null}

              {phone ? (
                <View style={ui.contactRow}>
                  <Pressable
                    onPress={() =>
                      openLink(`tel:${phone.replace(/[^\d+]/g, '')}`, 'Unable to open dialer')
                    }>
                    <Text style={[styles.shareholderMeta, ui.linkText]}>
                      {phone}
                    </Text>
                  </Pressable>
                  <View style={ui.phoneActions}>
                    <TouchableOpacity
                      style={[ui.phoneActionButton, ui.whatsappButton]}
                      onPress={() => handleWhatsapp(shareholder)}>
                      <Text style={ui.phoneActionText}>WhatsApp</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={ui.phoneActionButton}
                      onPress={() => handleAiCall(index, shareholder)}
                      disabled={aiCallingIndex === index}>
                      <Text style={ui.phoneActionText}>
                        {aiCallingIndex === index ? 'Calling...' : 'AI Call'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : null}

              {address ? (
                <Text style={styles.shareholderMeta}>{address}</Text>
              ) : null}

              {client?._id ? (
                <TouchableOpacity
                  style={ui.impersonateButton}
                  onPress={() => handleImpersonate(index, shareholder)}
                  disabled={impersonatingIndex !== null}>
                  <Text style={ui.impersonateText}>
                    {impersonatingIndex === index
                      ? 'Starting…'
                      : 'Login as this Client'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {canViewProfile ? (
                <Text style={ui.profileHint}>Click card to view profile</Text>
              ) : null}
            </View>
          );
        })
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}>
        <View style={ui.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={ui.modalCard}>
            <View style={ui.modalHeader}>
              <Text style={ui.modalTitle}>Add {labels.singular}</Text>
              <TouchableOpacity onPress={closeModal} disabled={saving} hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={ui.modalBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Text style={ui.fieldLabel}>Select Client</Text>
              <View style={ui.searchBox}>
                <Ionicons name="search-outline" size={16} color={colors.muted} />
                <TextInput
                  style={ui.searchInput}
                  value={query}
                  placeholder="Search clients..."
                  placeholderTextColor={colors.inputPlaceholder}
                  onChangeText={text => {
                    setQuery(text);
                    setSelectedClient(null);
                  }}
                  editable={!saving}
                />
                {searching ? (
                  <ActivityIndicator size="small" color={colors.accent} />
                ) : null}
              </View>
              {!selectedClient && results.length ? (
                <View>
                  {results.map((client, index) => (
                    <Pressable
                      key={client._id || client.id || index}
                      style={ui.resultItem}
                      onPress={() => {
                        setSelectedClient(client);
                        setQuery(getClientLabel(client));
                        setResults([]);
                      }}>
                      <Text style={ui.resultName}>{getClientLabel(client)}</Text>
                      {client.email ? (
                        <Text style={ui.resultEmail}>{client.email}</Text>
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {selectedClient ? (
                <View style={ui.selectedRow}>
                  <Text style={ui.selectedText} numberOfLines={1}>
                    Selected: {getClientLabel(selectedClient)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedClient(null);
                      setQuery('');
                    }}
                    disabled={saving}>
                    <Text style={ui.changeText}>Change</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              <Text style={[ui.fieldLabel, ui.spacedLabel]}>
                Role/Designation
              </Text>
              <View style={ui.designationRow}>
                {[labels.singular, 'Director'].map(role => {
                  const active = designation === role;
                  return (
                    <TouchableOpacity
                      key={role}
                      style={[
                        ui.designationButton,
                        active && ui.designationButtonActive,
                      ]}
                      onPress={() => setDesignation(role)}
                      disabled={saving}>
                      <Text
                        style={[
                          ui.designationText,
                          active && ui.designationTextActive,
                        ]}>
                        {role}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[ui.fieldLabel, ui.spacedLabel]}>
                {labels.ownership} (%)
              </Text>
              <TextInput
                style={ui.input}
                value={sharePercentage}
                onChangeText={setSharePercentage}
                placeholder="0"
                placeholderTextColor={colors.inputPlaceholder}
                keyboardType="decimal-pad"
                editable={!saving}
              />
              {error ? <Text style={ui.errorText}>{error}</Text> : null}
            </ScrollView>
            <View style={ui.modalFooter}>
              <TouchableOpacity
                style={ui.footerButton}
                onPress={closeModal}
                disabled={saving}>
                <Text style={ui.footerButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[ui.footerButton, ui.submitButton]}
                onPress={handleAdd}
                disabled={saving}>
                {saving ? (
                  <ActivityIndicator size="small" color={colors.surface} />
                ) : (
                  <Text style={[ui.footerButtonText, ui.submitButtonText]}>
                    Add {labels.singular}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal
        visible={Boolean(editing)}
        transparent
        animationType="fade"
        onRequestClose={closeEditModal}>
        <View style={ui.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={ui.modalCard}>
            <View style={ui.modalHeader}>
              <Text style={ui.modalTitle}>Edit {labels.ownership}</Text>
              <TouchableOpacity
                onPress={closeEditModal}
                disabled={savingPercentage}
                hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={ui.modalBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Text style={ui.fieldLabel}>{labels.ownership} (%)</Text>
              <TextInput
                style={ui.input}
                value={editValue}
                onChangeText={setEditValue}
                placeholder="0"
                placeholderTextColor={colors.inputPlaceholder}
                keyboardType="decimal-pad"
                editable={!savingPercentage}
              />
              {editError ? (
                <Text style={ui.errorText}>{editError}</Text>
              ) : null}
            </ScrollView>
            <View style={ui.modalFooter}>
              <TouchableOpacity
                style={ui.footerButton}
                onPress={closeEditModal}
                disabled={savingPercentage}>
                <Text style={ui.footerButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[ui.footerButton, ui.submitButton]}
                onPress={handleSavePercentage}
                disabled={savingPercentage}>
                {savingPercentage ? (
                  <ActivityIndicator size="small" color={colors.surface} />
                ) : (
                  <Text style={[ui.footerButtonText, ui.submitButtonText]}>
                    Save
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
};

export default CompanyShareholdersTab;
