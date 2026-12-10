import { font } from '../../../../../theme/typography';
import { appThemes } from '../../../../../theme/colors';
import { StyleSheet } from 'react-native';

export const makeEditCompanyStyles = colors => {
  const editColors = {
    primary: colors.primary,
    accent: colors.accent,
    primarySoft: colors.accentSoft,
    primaryBorder: colors.inputBorder,
    background: colors.background,
    surface: colors.surface,
    border: colors.border,
    text: colors.text,
    textMuted: colors.muted,
    textSoft: colors.subtle,
    danger: colors.danger,
    dangerSoft: colors.alertBackground,
    success: colors.primary,
    successSoft: colors.accentSoft,
    warning: colors.palette.hex_f59e0b,
    warningSoft: colors.palette.rgba_234_179_8_0_12,
  };

  const sharedStyles = StyleSheet.create({
    section: {
      backgroundColor: editColors.surface,
      borderRadius: 18,
      borderWidth: 0.4,
      borderColor: editColors.border,
      padding: 16,
      marginBottom: 14,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.05,
      shadowRadius: 14,
      elevation: 1,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 14,
    },
    sectionIcon: {
      width: 36,
      height: 36,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: editColors.primarySoft,
      marginRight: 10,
    },
    sectionTextWrap: {
      flex: 1,
    },
    sectionTitle: {
      fontSize: font.md,
      fontWeight: '700',
      color: editColors.text,
      letterSpacing: 0.1,
    },
    sectionSubtitle: {
      fontSize: font.sm,
      color: editColors.textMuted,
      marginTop: 2,
    },
    field: {
      marginBottom: 14,
    },
    fieldRow: {
      flexDirection: 'row',
      gap: 12,
    },
    fieldHalf: {
      flex: 1,
    },
    label: {
      fontSize: font.sm,
      fontWeight: '600',
      color: editColors.text,
      marginBottom: 6,
    },
    required: {
      color: editColors.danger,
    },
    input: {
      minHeight: 48,
      borderWidth: 0.4,
      borderColor: editColors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: font.base,
      color: editColors.text,
      backgroundColor: colors.inputBackground,
    },
    inputMultiline: {
      minHeight: 108,
      textAlignVertical: 'top',
    },
    inputError: {
      borderColor: editColors.danger,
      backgroundColor: editColors.dangerSoft,
    },
    inputDisabled: {
      opacity: 0.6,
    },
    inputText: {
      fontSize: font.base,
      color: editColors.text,
    },
    placeholder: {
      color: editColors.textSoft,
    },
    helper: {
      fontSize: font.small,
      color: editColors.textMuted,
      marginTop: 5,
    },
    clientSearchIndicator: {
      marginBottom: 12,
    },
    clientNoResults: {
      marginBottom: 12,
    },
    clientSearchResults: {
      marginTop: -8,
    },
    clientResult: {
      backgroundColor: colors.inputBackground,
    },
    helperError: {
      color: editColors.danger,
    },
    select: {
      minHeight: 48,
      borderWidth: 0.4,
      borderColor: editColors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.inputBackground,
    },
    selectValue: {
      flex: 1,
      fontSize: font.base,
      color: editColors.text,
      marginRight: 8,
    },
    selectPlaceholder: {
      color: editColors.textSoft,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: colors.backdrop,
      justifyContent: 'flex-end',
    },
    modalSheet: {
      backgroundColor: editColors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingTop: 10,
      paddingBottom: 18,
      maxHeight: '72%',
    },
    modalHandle: {
      alignSelf: 'center',
      width: 44,
      height: 5,
      borderRadius: 3,
      backgroundColor: colors.border,
      marginBottom: 8,
    },
    modalTitle: {
      fontSize: font.md,
      fontWeight: '700',
      color: editColors.text,
      textAlign: 'center',
      paddingVertical: 10,
    },
    modalOption: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 22,
      paddingVertical: 15,
      borderTopWidth: 0.4,
      borderTopColor: colors.border,
    },
    modalOptionActive: {
      backgroundColor: editColors.primarySoft,
    },
    modalOptionText: {
      fontSize: font.base,
      color: editColors.text,
      flex: 1,
      marginRight: 12,
    },
    modalOptionTextActive: {
      color: editColors.primary,
      fontWeight: '600',
    },
    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 14,
      borderRadius: 14,
      borderWidth: 0.4,
      borderStyle: 'dashed',
      borderColor: editColors.primaryBorder,
      backgroundColor: editColors.primarySoft,
    },
    addButtonText: {
      fontSize: font.bodySmall,
      fontWeight: '700',
      color: editColors.primary,
    },
    modalBottomSpacer: {
      height: 16,
    },
    memberCard: {
      borderWidth: 0.4,
      borderColor: editColors.border,
      borderRadius: 16,
      padding: 14,
      marginBottom: 12,
      backgroundColor: colors.cardHighlight,
    },
    memberHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    memberIdentity: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      marginRight: 8,
    },
    memberAvatar: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: editColors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },
    memberName: {
      fontSize: font.bodySmall,
      fontWeight: '700',
      color: editColors.text,
    },
    memberMeta: {
      fontSize: font.small,
      color: editColors.textMuted,
      marginTop: 2,
    },
    removeButton: {
      width: 36,
      height: 36,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: editColors.dangerSoft,
    },
    totalCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      backgroundColor: editColors.primarySoft,
      borderWidth: 0.4,
      borderColor: editColors.primaryBorder,
      marginBottom: 14,
    },
    totalCardWarning: {
      backgroundColor: editColors.warningSoft,
      borderColor: colors.palette.hex_fcd34d,
    },
    totalLabel: {
      fontSize: font.sm,
      fontWeight: '600',
      color: editColors.textMuted,
    },
    totalValue: {
      fontSize: font.lg,
      fontWeight: '800',
      color: editColors.primary,
    },
    totalValueWarning: {
      color: editColors.warning,
    },
    totalHint: {
      fontSize: font.xs,
      color: editColors.textMuted,
      marginTop: 2,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: 18,
      paddingHorizontal: 12,
    },
    emptyTitle: {
      fontSize: font.bodySmall,
      fontWeight: '700',
      color: editColors.text,
      marginTop: 8,
    },
    emptyText: {
      fontSize: font.small,
      color: editColors.textMuted,
      textAlign: 'center',
      marginTop: 3,
      marginBottom: 14,
    },
  });

  const screenStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: editColors.background,
    },
    flex: {
      flex: 1,
    },
    addButtonSpacing: {
      marginTop: 4,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 24,
    },
    stepWrapper: {
      paddingHorizontal: 4,
      paddingTop: 14,
      paddingBottom: 4,
      backgroundColor: editColors.surface,
      borderBottomWidth: 1,
      borderBottomColor: editColors.border,
    },
    stepRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    stepTrack: {
      position: 'absolute',
      top: 30,
      left: '18%',
      right: '18%',
      height: 2.5,
      borderRadius: 2,
      backgroundColor: editColors.border,
    },
    stepNode: {
      alignItems: 'center',
      flex: 1,
    },
    stepCircle: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 0.4,
      borderColor: editColors.border,
      backgroundColor: editColors.surface,
    },
    stepCircleActive: {
      borderColor: editColors.primary,
      backgroundColor: editColors.primary,
    },
    stepCircleDone: {
      borderColor: editColors.accent,
      backgroundColor: editColors.accent,
    },
    stepNumber: {
      fontSize: font.bodySmall,
      fontWeight: '700',
      color: editColors.textSoft,
    },
    stepNumberActive: {
      color: colors.buttonText,
    },
    stepLabel: {
      fontSize: font.small,
      fontWeight: '600',
      color: editColors.textMuted,
      marginTop: 6,
    },
    stepLabelActive: {
      color: editColors.primary,
    },
    stepLabelDone: {
      color: editColors.accent,
    },
    stepSubtitle: {
      fontSize: font.small,
      color: editColors.textMuted,
      textAlign: 'center',
      marginTop: 10,
    },
    bottomBar: {
      borderTopWidth: 1,
      borderTopColor: editColors.border,
      backgroundColor: editColors.surface,
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 12,
    },
    bottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    backButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 50,
      paddingHorizontal: 34,
      borderRadius: 14,
      borderWidth: 0.4,
      borderColor: editColors.border,
      backgroundColor: editColors.surface,
    },
    backButtonText: {
      fontSize: font.base,
      fontWeight: '600',
      color: editColors.text,
    },
    backIconCircle: {
      width: 28,
      height: 28,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.sheet,
    },
    primaryButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 50,
      borderRadius: 14,
      backgroundColor: colors.buttonBackground,
      shadowColor: colors.buttonBackground,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.25,
      shadowRadius: 12,
      elevation: 3,
    },
    primaryButtonDisabled: {
      opacity: 0.55,
    },
    primaryButtonText: {
      fontSize: font.base,
      fontWeight: '700',
      color: colors.buttonText,
    },
    bottomHint: {
      fontSize: font.small,
      color: editColors.textMuted,
      textAlign: 'center',
      marginTop: 8,
    },
    loadingBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 32,
    },
    warningBanner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      backgroundColor: editColors.warningSoft,
      borderWidth: 0.4,
      borderColor: colors.palette.hex_fcd34d,
      borderRadius: 12,
      padding: 12,
      marginBottom: 14,
    },
    warningText: {
      flex: 1,
      fontSize: font.small,
      color: editColors.warning,
      lineHeight: 16,
    },
    loadingText: {
      fontSize: font.bodySmall,
      color: editColors.textMuted,
      marginTop: 10,
    },
    errorBox: {
      backgroundColor: editColors.dangerSoft,
      borderRadius: 14,
      padding: 16,
      borderWidth: 0.4,
      borderColor: colors.alertBorder,
      alignItems: 'center',
    },
    errorTitle: {
      fontSize: font.base,
      fontWeight: '700',
      color: editColors.danger,
      marginBottom: 4,
    },
    errorText: {
      fontSize: font.sm,
      color: colors.danger,
      textAlign: 'center',
      marginBottom: 12,
    },
    retryButton: {
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: editColors.danger,
    },
    retryButtonText: {
      fontSize: font.sm,
      fontWeight: '700',
      color: colors.palette.hex_ffffff,
    },
  });

  return { editColors, sharedStyles, screenStyles };
};

const lightStyles = makeEditCompanyStyles(appThemes.light);

export const editColors = lightStyles.editColors;
export const sharedStyles = lightStyles.sharedStyles;
export const screenStyles = lightStyles.screenStyles;
