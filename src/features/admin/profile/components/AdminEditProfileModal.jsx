import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { font } from '../../../../theme/typography';
import { s } from '../../../../theme/responsive';
import { useResolvedThemeMode, useThemeColors } from '../../../../theme/colors';

const AdminEditProfileModal = ({
  visible,
  onClose,
  onSave,
  name,
  phone,
  onChangeName,
  onChangePhone,
  isSaving,
}) => {
  const colors = useThemeColors();
  const effectiveMode = useResolvedThemeMode();
  const isDark = effectiveMode === 'dark';
  const cardBackground = isDark ? colors.cardElevated : colors.cardHighlight;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          disabled={isSaving}
        />
        <View style={[styles.modalCard, { backgroundColor: cardBackground }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Edit Profile
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close edit profile"
              disabled={isSaving}
              hitSlop={8}>
              <FontAwesome name="close" size={18} color={colors.muted} />
            </Pressable>
          </View>

          <Text style={[styles.inputLabel, { color: colors.text }]}>Name</Text>
          <TextInput
            style={[
              styles.modalInput,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.cardHighlight,
              },
            ]}
            value={name}
            onChangeText={onChangeName}
            placeholder="Enter your name"
            placeholderTextColor={colors.muted}
            autoCapitalize="words"
            editable={!isSaving}
          />
          <Text style={[styles.inputLabel, { color: colors.text }]}>Phone</Text>
          <TextInput
            style={[
              styles.modalInput,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.cardHighlight,
              },
            ]}
            value={phone}
            onChangeText={onChangePhone}
            placeholder="Enter your phone number"
            placeholderTextColor={colors.muted}
            keyboardType="phone-pad"
            editable={!isSaving}
          />

          <View style={styles.modalActions}>
            <Pressable
              style={[styles.cancelButton, { backgroundColor: colors.cardHighlight }]}
              onPress={onClose}
              disabled={isSaving}>
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.saveButton,
                { backgroundColor: colors.buttonBackground },
                isSaving && styles.saveButtonDisabled,
              ]}
              onPress={onSave}
              disabled={isSaving}>
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.buttonText} />
              ) : (
                <Text style={[styles.saveButtonText, { color: colors.buttonText }]}>
                  Save
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default AdminEditProfileModal;

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: s(20),
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    padding: s(20),
    borderRadius: s(16),
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: s(16),
  },
  modalTitle: {
    fontSize: font.xl,
    fontWeight: '700',
  },
  inputLabel: {
    fontSize: font.sm,
    fontWeight: '600',
    marginBottom: s(6),
  },
  modalInput: {
    minHeight: s(46),
    borderWidth: 0.4,
    borderRadius: s(8),
    paddingHorizontal: s(12),
    marginBottom: s(14),
    fontSize: font.base,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: s(10),
    marginTop: s(4),
  },
  cancelButton: {
    minWidth: s(84),
    minHeight: s(42),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: s(8),
  },
  cancelButtonText: {
    fontSize: font.sm,
    fontWeight: '600',
  },
  saveButton: {
    minWidth: s(84),
    minHeight: s(42),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: s(8),
  },
  saveButtonDisabled: { opacity: 0.65 },
  saveButtonText: {
    fontSize: font.sm,
    fontWeight: '600',
  },
});
