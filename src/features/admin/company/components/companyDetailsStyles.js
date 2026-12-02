import { font } from '../../../../theme/typography';
import { StyleSheet } from 'react-native';
import { appThemes } from '../../../../theme/colors';

export const getStatusToneColors = (tone, colors) => {
  const isDark = colors.mode === 'dark';
  switch (tone) {
    case 'green':
      return {
        backgroundColor: isDark
          ? colors.palette.rgba_34_197_94_0_2
          : colors.palette.hex_dcfce7,
        color: isDark ? colors.palette.hex_4ade80 : colors.palette.hex_166534,
      };
    case 'amber':
      return {
        backgroundColor: isDark
          ? colors.palette.rgba_234_179_8_0_15
          : colors.palette.hex_fef3c7,
        color: isDark ? colors.palette.hex_fcd34d : colors.palette.hex_b45309,
      };
    case 'red':
      return {
        backgroundColor: isDark
          ? colors.palette.rgba_220_38_38_0_25
          : colors.palette.hex_fee2e2,
        color: isDark ? colors.palette.hex_fca5a5 : colors.palette.hex_b91c1c,
      };
    case 'blue':
      return {
        backgroundColor: isDark
          ? colors.palette.rgba_59_130_246_0_2
          : colors.palette.hex_dbeafe,
        color: isDark ? colors.palette.hex_93c5fd : colors.palette.hex_1d4ed8,
      };
    default:
      return {
        backgroundColor: isDark
          ? colors.palette.rgba_148_163_184_0_12
          : colors.palette.hex_f1f5f9,
        color: isDark ? colors.palette.hex_cbd5e1 : colors.palette.hex_475569,
      };
  }
};

export const makeStyles = colors => {
  const green = getStatusToneColors('green', colors);
  const amber = getStatusToneColors('amber', colors);
  const red = getStatusToneColors('red', colors);
  const gray = getStatusToneColors('gray', colors);

  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      padding: 16,
      paddingBottom: 32,
    },
    topNav: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    topNavButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    topNavTitle: {
      flex: 1,
      textAlign: 'center',
      fontSize: font.md,
      fontWeight: '700',
      color: colors.text,
      marginHorizontal: 8,
    },
    centeredState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
    },
    stateText: {
      marginTop: 12,
      fontSize: font.bodySmall,
      color: colors.muted,
    },
    errorText: {
      marginTop: 12,
      fontSize: font.bodySmall,
      color: colors.danger,
      textAlign: 'center',
    },
    retryButton: {
      marginTop: 16,
      backgroundColor: colors.buttonBackground,
      paddingHorizontal: 24,
      paddingVertical: 10,
      borderRadius: 8,
    },
    retryButtonText: {
      color: colors.buttonText,
      fontSize: font.bodySmall,
      fontWeight: '600',
    },
    inlineError: {
      marginBottom: 12,
      fontSize: font.small,
      color: colors.danger,
    },
    headerCard: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
    },
    headerTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    companyAvatar: {
      width: 46,
      height: 46,
      borderRadius: 10,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    companyAvatarText: {
      fontSize: font.title,
      fontWeight: '700',
      color: colors.accent,
    },
    headerTextWrap: {
      flex: 1,
      marginRight: 8,
    },
    companyName: {
      fontSize: font.md,
      fontWeight: '700',
      color: colors.text,
    },
    locationRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
    },
    locationText: {
      fontSize: font.small,
      color: colors.muted,
      marginLeft: 4,
      flex: 1,
    },
    statusPill: {
      maxWidth: 130,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
    },
    statusPillText: {
      fontSize: font.caption,
      fontWeight: '700',
      textTransform: 'uppercase',
    },
    headerActionsRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 14,
    },
    headerAction: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      paddingVertical: 9,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.sheet,
    },
    headerActionText: {
      fontSize: font.xs,
      fontWeight: '600',
      color: colors.text,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 20,
      marginBottom: 10,
    },
    sectionTitle: {
      fontSize: font.base,
      fontWeight: '700',
      color: colors.text,
    },
    criticalPill: {
      backgroundColor: colors.alertBackground,
      borderRadius: 10,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    criticalPillText: {
      fontSize: font.caption,
      fontWeight: '700',
      color: colors.danger,
      textTransform: 'uppercase',
    },
    complianceGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
    },
    complianceCard: {
      width: '48.5%',
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      marginBottom: 10,
      minHeight: 118,
      justifyContent: 'space-between',
    },
    complianceCardWide: {
      width: '100%',
    },
    complianceTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    iconCircle: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    complianceTitle: {
      fontSize: font.sm,
      fontWeight: '700',
      color: colors.text,
      marginTop: 8,
      lineHeight: 16,
    },
    complianceBottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 6,
    },
    complianceSubtitle: {
      flex: 1,
      fontSize: font.xs,
      color: colors.muted,
      marginRight: 4,
    },
    addonSectionTitle: {
      marginTop: 24,
      marginBottom: 12,
    },

    timelineSectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    timelineSectionHeading: {
      fontSize: font.md,
      fontWeight: '600',
      color: colors.text,
    },
    timelineCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      overflow: 'hidden',
    },
    timelineCardSpacing: {
      marginTop: 12,
    },
    timelineCardHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 12,
      gap: 12,
    },
    timelineCardTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 10,
    },
    timelineIconCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timelineCardTitleWrap: {
      flex: 1,
    },
    timelineCardTitle: {
      fontSize: font.md,
      fontWeight: '600',
      color: colors.text,
    },
    timelineCardSubtitle: {
      fontSize: font.sm,
      color: colors.muted,
      marginTop: 2,
    },
    timelineStatusPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: gray.backgroundColor,
    },
    timelineStatusPillGreen: {
      backgroundColor: green.backgroundColor,
    },
    timelineStatusPillAmber: {
      backgroundColor: amber.backgroundColor,
    },
    timelineStatusPillRed: {
      backgroundColor: red.backgroundColor,
    },
    timelineStatusPillGray: {
      backgroundColor: gray.backgroundColor,
    },
    timelineStatusPillText: {
      fontSize: font.small,
      fontWeight: '600',
      color: gray.color,
    },
    timelineStatusPillTextGreen: {
      color: green.color,
    },
    timelineStatusPillTextAmber: {
      color: amber.color,
    },
    timelineStatusPillTextRed: {
      color: red.color,
    },
    timelineStatusPillTextGray: {
      color: gray.color,
    },
    timelineCardBody: {
      paddingHorizontal: 16,
      paddingBottom: 12,
      gap: 10,
    },
    timelineInfoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    timelineInfoLabel: {
      fontSize: font.sm,
      color: colors.muted,
    },
    timelineInfoValue: {
      fontSize: font.bodySmall,
      fontWeight: '500',
      color: colors.text,
    },
    timelineInfoValueWarn: {
      color: colors.danger,
    },
    timelineCardActions: {
      flexDirection: 'row',
      borderTopWidth: 1,
      borderTopColor: colors.sheet,
    },
    timelineActionBtn: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
    },
    timelineActionBtnPrimary: {
      backgroundColor: colors.accentSoft,
    },
    timelineActionBtnSecondary: {
      backgroundColor: colors.surface,
    },
    timelineActionBtnTextPrimary: {
      fontSize: font.bodySmall,
      fontWeight: '600',
      color: colors.accent,
    },
    timelineActionBtnTextSecondary: {
      fontSize: font.bodySmall,
      fontWeight: '600',
      color: colors.muted,
    },
    addonGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      gap: 10,
    },
    addonCard: {
      width: '48.5%',
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      minHeight: 108,
    },
    addonHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    addonIconCircle: {
      backgroundColor: colors.accentSoft,
    },
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 14,
      marginTop: 18,
    },
    bannerIcon: {
      width: 40,
      height: 40,
      borderRadius: 10,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    bannerTextWrap: {
      flex: 1,
      marginRight: 8,
    },
    bannerTitle: {
      fontSize: font.sm,
      fontWeight: '700',
      color: colors.accent,
    },
    bannerSubtitle: {
      fontSize: font.xs,
      color: colors.muted,
      marginTop: 3,
    },
    detailsHeaderRow: {
      marginTop: 20,
    },
    linkText: {
      fontSize: font.sm,
      fontWeight: '600',
      color: colors.accent,
    },
    detailsCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
    },
    infoCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingTop: 14,
      paddingBottom: 4,
      marginBottom: 12,
    },
    cardTitle: {
      fontSize: font.bodySmall,
      fontWeight: '700',
      color: colors.text,
    },
    cardSubtitle: {
      fontSize: font.small,
      color: colors.subtle,
      marginTop: 3,
    },
    infoCardBody: {
      marginTop: 4,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      paddingVertical: 10,
      gap: 12,
    },
    infoRowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: colors.sheet,
    },
    infoLabel: {
      flex: 1,
      fontSize: font.sm,
      color: colors.muted,
    },
    infoValue: {
      flex: 1.2,
      fontSize: font.sm,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'right',
    },
    recordsHeaderCard: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      marginBottom: 14,
    },
    recordsCompanyName: {
      fontSize: font.md,
      fontWeight: '700',
      color: colors.text,
    },
    recordsLocation: {
      fontSize: font.small,
      color: colors.muted,
      marginTop: 4,
    },
    recordsActionsRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 12,
    },
    recordsActionButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 9,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.sheet,
    },
    recordsEditText: {
      fontSize: font.small,
      fontWeight: '600',
      color: colors.text,
    },
    tabsScroll: {
      marginHorizontal: -16,
      marginBottom: 14,
    },
    tabsContent: {
      paddingHorizontal: 16,
      gap: 8,
    },
    tabButton: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    activeTabButton: {
      backgroundColor: colors.buttonBackground,
      borderColor: colors.buttonBackground,
    },
    tabText: {
      fontSize: font.small,
      fontWeight: '600',
      color: colors.muted,
    },
    activeTabText: {
      color: colors.buttonText,
    },
    emptyBox: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 36,
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    emptyText: {
      marginTop: 8,
      fontSize: font.base,
      color: colors.muted,
    },
    activityLogList: {
      marginBottom: 16,
    },
    manualLogCard: {
      padding: 14,
      marginBottom: 16,
      backgroundColor: colors.sheet,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    manualLogLabel: {
      marginBottom: 8,
      fontSize: font.sm,
      fontWeight: '600',
      color: colors.muted,
    },
    manualLogPickerWrap: {
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      borderRadius: 8,
      backgroundColor: colors.inputBackground,
      overflow: 'hidden',
    },
    manualLogPicker: {
      height: 48,
      color: colors.inputText,
    },
    manualLogInput: {
      minHeight: 88,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      borderRadius: 8,
      backgroundColor: colors.inputBackground,
      fontSize: font.bodySmall,
      color: colors.inputText,
    },
    manualLogSubmit: {
      minHeight: 40,
      alignSelf: 'flex-end',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 10,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: colors.buttonBackground,
    },
    manualLogSubmitDisabled: {
      opacity: 0.6,
    },
    manualLogSubmitText: {
      fontSize: font.sm,
      fontWeight: '600',
      color: colors.buttonText,
    },
    activityCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      padding: 14,
      marginBottom: 10,
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    activityIconWrap: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accentSoft,
    },
    activityManualIconWrap: {
      backgroundColor: colors.accentSoft,
    },
    activityContent: {
      flex: 1,
    },
    activityHeader: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      columnGap: 8,
      rowGap: 2,
    },
    activityAction: {
      flexShrink: 1,
      fontSize: font.bodySmall,
      fontWeight: '700',
      color: colors.text,
    },
    activityDate: {
      fontSize: font.xs,
      color: colors.subtle,
    },
    activityDetails: {
      marginTop: 4,
      fontSize: font.bodySmall,
      lineHeight: 20,
      color: colors.muted,
    },
    activityMeta: {
      marginTop: 5,
      fontSize: font.xs,
      color: colors.subtle,
    },
    activityErrorText: {
      marginTop: 8,
      fontSize: font.sm,
      textAlign: 'center',
      color: colors.danger,
    },
    activityRetryButton: {
      marginTop: 12,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: colors.buttonBackground,
    },
    activityRetryText: {
      fontSize: font.sm,
      fontWeight: '600',
      color: colors.buttonText,
    },
    filingHistoryGroup: {
      marginBottom: 12,
      paddingHorizontal: 14,
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    filingHistoryTitle: {
      paddingTop: 12,
      paddingBottom: 8,
      fontSize: font.bodySmall,
      fontWeight: '700',
      color: colors.text,
    },
    filingHistoryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingVertical: 11,
      borderTopWidth: 1,
      borderTopColor: colors.sheet,
    },
    filingHistoryRowLast: {
      borderBottomWidth: 0,
    },
    filingHistoryDetails: {
      flex: 1,
    },
    filingHistoryYear: {
      fontSize: font.sm,
      fontWeight: '600',
      color: colors.text,
    },
    filingHistoryDate: {
      marginTop: 3,
      fontSize: font.xs,
      color: colors.muted,
    },
    filingHistoryReason: {
      marginTop: 4,
      fontSize: font.xs,
      color: colors.muted,
    },
    shareholderCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      marginBottom: 10,
    },
    shareholderTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    shareholderAvatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },
    shareholderAvatarText: {
      fontSize: font.lg,
      fontWeight: '700',
      color: colors.accent,
    },
    shareholderTextWrap: {
      flex: 1,
      marginRight: 8,
    },
    shareholderName: {
      fontSize: font.base,
      fontWeight: '700',
      color: colors.text,
    },
    shareholderMeta: {
      fontSize: font.bodySmall,
      color: colors.muted,
      marginTop: 2,
    },
    sharePill: {
      backgroundColor: green.backgroundColor,
      borderRadius: 10,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    sharePillText: {
      fontSize: font.bodySmall,
      fontWeight: '700',
      color: green.color,
    },
    shareholderFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 10,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.sheet,
    },
    shareholderDesignation: {
      fontSize: font.bodySmall,
      color: colors.muted,
      marginLeft: 4,
    },
    ownershipText: {
      marginTop: 6,
      fontSize: font.bodySmall,
      fontWeight: '600',
      color: colors.muted,
    },
    docSection: {
      marginBottom: 4,
    },
    docSectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    docSectionTitle: {
      fontSize: font.sm,
      fontWeight: '700',
      color: colors.text,
    },
    docCountPill: {
      backgroundColor: colors.sheet,
      borderRadius: 10,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    docCountText: {
      fontSize: font.xs,
      fontWeight: '700',
      color: colors.muted,
    },
    docRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingVertical: 14,
      paddingHorizontal: 12,
      marginBottom: 10,
      minHeight: 82,
    },
    docIcon: {
      width: 34,
      height: 34,
      borderRadius: 8,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },
    docTextWrap: {
      flex: 1,
    },
    docName: {
      fontSize: font.small,
      fontWeight: '600',
      color: colors.text,
    },
    docMeta: {
      fontSize: font.xs,
      color: colors.subtle,
      marginTop: 2,
    },
    docEmptyText: {
      fontSize: font.xs,
      color: colors.subtle,
      marginBottom: 10,
    },
    timelineWrap: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
    },
    timelineItem: {
      flexDirection: 'row',
    },
    timelineRail: {
      width: 20,
      alignItems: 'center',
    },
    timelineDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.accent,
      marginTop: 4,
    },
    timelineLine: {
      flex: 1,
      width: 2,
      backgroundColor: colors.border,
      marginTop: 4,
    },
    timelineBody: {
      flex: 1,
      paddingBottom: 16,
      marginLeft: 4,
    },
    timelineBodyLast: {
      paddingBottom: 2,
    },
    timelineTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    timelineStatus: {
      flex: 1,
      fontSize: font.sm,
      fontWeight: '700',
      color: colors.text,
    },
    timelineDate: {
      fontSize: font.xs,
      color: colors.subtle,
    },
    timelineNote: {
      fontSize: font.small,
      color: colors.muted,
      marginTop: 4,
      lineHeight: 16,
    },
    timelineActor: {
      fontSize: font.xs,
      color: colors.subtle,
      marginTop: 4,
    },
    webCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      overflow: 'hidden',
    },
    webCardSpacing: {
      marginTop: 12,
    },
    webCardHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 12,
      gap: 12,
    },
    webCardTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 10,
    },
    webIconCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accentSoft,
    },
    webIconCirclePurple: {
      backgroundColor: colors.accentSoft,
    },
    webCardTitleWrap: {
      flex: 1,
    },
    webCardTitle: {
      fontSize: font.md,
      fontWeight: '600',
      color: colors.text,
    },
    webCardSubtitle: {
      fontSize: font.sm,
      color: colors.muted,
      marginTop: 2,
    },
    webPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    webPillGreen: {
      backgroundColor: green.backgroundColor,
    },
    webPillAmber: {
      backgroundColor: amber.backgroundColor,
    },
    webPillRed: {
      backgroundColor: red.backgroundColor,
    },
    webPillGray: {
      backgroundColor: gray.backgroundColor,
    },
    webPillText: {
      fontSize: font.small,
      fontWeight: '600',
    },
    webPillTextGreen: {
      color: green.color,
    },
    webPillTextAmber: {
      color: amber.color,
    },
    webPillTextRed: {
      color: red.color,
    },
    webPillTextGray: {
      color: gray.color,
    },
    webCardBody: {
      paddingHorizontal: 16,
      paddingBottom: 12,
      gap: 10,
    },
    webInfoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    webInfoLabel: {
      fontSize: font.sm,
      color: colors.muted,
    },
    webInfoValue: {
      fontSize: font.bodySmall,
      fontWeight: '500',
      color: colors.text,
    },
    webInfoValueWarn: {
      color: colors.danger,
    },
    webCardActions: {
      flexDirection: 'row',
      borderTopWidth: 1,
      borderTopColor: colors.sheet,
    },
    webActionPrimary: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
      backgroundColor: colors.accentSoft,
    },
    webActionSecondary: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
      backgroundColor: colors.surface,
      borderLeftWidth: 1,
      borderLeftColor: colors.sheet,
    },
    webActionPrimaryText: {
      fontSize: font.bodySmall,
      fontWeight: '600',
      color: colors.accent,
    },
    webActionSecondaryText: {
      fontSize: font.bodySmall,
      fontWeight: '600',
      color: colors.muted,
    },
    webAddonCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      overflow: 'hidden',
      marginBottom: 12,
    },
    recentActivityCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      overflow: 'hidden',
    },
    recentActivityRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      gap: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.sheet,
    },
    recentActivityRowLast: {
      borderBottomWidth: 0,
    },
    recentActivityIconWrap: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.sheet,
    },
    recentActivityTextWrap: {
      flex: 1,
    },
    recentActivityTitle: {
      fontSize: font.bodySmall,
      fontWeight: '500',
      color: colors.text,
    },
    recentActivityDate: {
      fontSize: font.sm,
      color: colors.muted,
      marginTop: 2,
    },
  });
};

export const styles = makeStyles(appThemes.light);
