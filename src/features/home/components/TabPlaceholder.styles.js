// TabPlaceholder.styles.ts में ये प्रॉपर्टीज सुनिश्चित करें:
import { StyleSheet } from 'react-native';
import { font } from '../../../theme/typography';
import { s } from '../../../theme/responsive';
export default StyleSheet.create({
    container: {
        paddingTop: 1,
        padding: 2,
    },
    themeButton: {
        padding: 10,
        borderRadius: 20,
        borderWidth: 1,
    },
    healthCard: {
        borderRadius: 12,
        padding: 8,
        borderWidth: 1,
        marginBottom: 20,
    },
    healthHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    healthTitle: {
        fontSize: font.base,
    },
    healthPercentage: {
        fontSize: font.xxl,
        fontWeight: '400',
    },
    progressBarBackground: {
        height: 6,
        borderRadius: 3,
        marginBottom: 8,
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 3,
    },
    healthSubtext: {
        fontSize: font.sm,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
        alignItems: 'center',
    },
    sectionTitleText: {
        fontSize: font.base,
        fontWeight: '700',
        letterSpacing: 0.3,
    },
    mainCard: {
        borderRadius: s(14),
        padding: s(14),
        borderWidth: 1,
        marginBottom: s(10),
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconWrap: {
        width: s(40),
        height: s(40),
        borderRadius: s(12),
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTextBlock: {
        flex: 1,
        marginLeft: s(12),
    },
    sectionTitle: {
        fontSize: font.base,
        fontWeight: '700',
    },
    sectionSubtitle: {
        fontSize: font.sm,
        marginTop: s(2),
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: s(4),
    },
    dateText: {
        fontSize: font.small,
        marginLeft: s(4),
    },
    badgeWrap: {
        paddingHorizontal: s(10),
        paddingVertical: s(5),
        borderRadius: 999,
    },
    badgeArrowWrapper: {
        flexDirection: 'column',
        gap: 2,
        alignItems: 'center',
    },
    arrowIcon: {
        marginLeft: s(6),
    },
    badgeText: {
        fontSize: font.small,
        fontWeight: '700',
    },
    renewButton: {
        paddingHorizontal: s(12),
        paddingVertical: s(6),
        borderRadius: s(8),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    renewButtonText: {
        fontSize: font.small,
        fontWeight: '700',
    },
    bottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: s(8),
    },
    expandedDetails: {
        marginTop: 12,
    },
    divider: {
        height: 1,
        marginTop: s(10),
        marginBottom: s(10),
    },
    detailLabel: {
        fontSize: font.small,
        fontWeight: '400',
    },
    detailValue: {
        fontSize: font.base,
        marginTop: 2,
        marginBottom: 8,
    },
    detailGrid: {
        flexDirection: 'row',
    },
    gridColumn: {
        flex: 1,
    },
});
