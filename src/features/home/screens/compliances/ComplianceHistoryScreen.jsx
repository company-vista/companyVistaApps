import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Pressable, ActivityIndicator, StatusBar } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { useThemeColors, themePalette, makeThemeStyles } from '../../../../theme/colors';
import { font } from '../../../../theme/typography';
import { useAppSelector } from '../../../../store/hooks';
import { fetchCompanyComplianceHistory, fetchUkComplianceHistory } from '../../api/clientProfileApi';
import { formatDate } from '../../../../constants/dateFormatter';
import { capitalizeCompanyName } from '../../../../constants/convertFirstChar';
import { s } from '../../../../theme/responsive';
const ComplianceHistoryScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const selectedAction = route.params.selectedAction;
    const colors = useThemeColors();
    const token = useAppSelector(state => state.auth.token);
    const [history, setHistory] = useState([]);
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState('');
    const getStatusBadgeStyle = (status) => {
        const normalized = String(status ?? '').toLowerCase();
        if (normalized.includes('expired') || normalized.includes('overdue')) {
            return { backgroundColor: themePalette.hex_fee2e2, color: themePalette.hex_b91c1c };
        }
        if (normalized.includes('pending') || normalized.includes('due')) {
            return { backgroundColor: themePalette.hex_fef3c7, color: themePalette.hex_92400e };
        }
        return { backgroundColor: themePalette.hex_dcfce7, color: themePalette.hex_166534 };
    };
    const badgeStyle = getStatusBadgeStyle(selectedAction.status);
    useEffect(() => {
        let isMounted = true;
        const loadHistory = async () => {
            setHistoryError('');
            setHistory([]);
            if (!selectedAction.companyId) {
                setHistoryError('Company ID unavailable. Unable to load compliance history.');
                return;
            }
            if (!token) {
                setHistoryError('Authentication token missing.');
                return;
            }
            setIsHistoryLoading(true);
            const result = selectedAction.complianceSource === 'uk'
                ? await fetchUkComplianceHistory({
                    companyId: selectedAction.companyId,
                    token,
                })
                : await fetchCompanyComplianceHistory({
                    companyId: selectedAction.companyId,
                    token,
                });
            if (!isMounted) {
                return;
            }
            if (!result.isSuccess) {
                setHistoryError(result.error || 'Unable to load compliance history.');
                setHistory([]);
            }
            else {
                setHistory(result.history ?? []);
            }
            setIsHistoryLoading(false);
        };
        loadHistory();
        return () => {
            isMounted = false;
        };
    }, [selectedAction.companyId, selectedAction.complianceSource, token]);
    const actionMatchTerms = React.useMemo(() => {
        switch (selectedAction.id) {
            case 'address':
                return ['address', 'registered address', 'address renewal'];
            case 'resident':
                return ['agent', 'registered agent', 'resident', 'resident agent'];
            case 'agent_address':
                return ['address', 'registered address', 'registered agent', 'agent', 'resident'];
            case 'itin':
                return ['itin', 'tax id', 'taxpayer id', 'tax identification'];
            case 'annual_filing':
                return ['annual filing', 'state filing', 'annual', 'state'];
            case 'federal_filing':
                return ['federal filing', 'federal', 'tax filing', 'tax'];
            default:
                return [selectedAction.title.toLowerCase()];
        }
    }, [selectedAction.id, selectedAction.title]);
    const getActionSegmentKeys = () => {
        if (selectedAction.complianceSource === 'uk') {
            return [selectedAction.id];
        }
        switch (selectedAction.id) {
            case 'agent_address':
                return ['Address', 'resident'];
            case 'address':
                return ['Address'];
            case 'resident':
                return ['resident'];
            case 'itin':
                return ['itin'];
            case 'annual_filing':
                return ['annualFiling'];
            case 'federal_filing':
                return ['federalTaxFiling'];
            default:
                return [];
        }
    };
    const getHistorySegment = (record) => {
        const segmentKey = getActionSegmentKeys().find(key => record[key] && typeof record[key] === 'object' && !Array.isArray(record[key]));
        return segmentKey ? record[segmentKey] : record;
    };
    const matchesSelectedAction = (record) => {
        const hasSegment = getActionSegmentKeys().some(key => record[key] && typeof record[key] === 'object' && !Array.isArray(record[key]));
        const target = getHistorySegment(record);
        const candidate = [
            target.title,
            target.name,
            target.complianceName,
            target.status,
            target.subtitle,
            record.title,
            record.complianceName,
            record.name,
            record.subtitle,
        ]
            .filter(Boolean)
            .map(value => String(value).toLowerCase())
            .join(' ');
        return hasSegment || actionMatchTerms.some(term => candidate.includes(term));
    };
    const getHistoryDueDate = (record) => {
        const segment = getHistorySegment(record);
        return (segment.dueDate ??
            segment.due_date ??
            segment.duedate ??
            segment.due ??
            segment.deadline ??
            segment.dueDateString ??
            segment.due_date_string ??
            segment.effectiveFrom ??
            record.dueDate ??
            record.date ??
            '');
    };
    const getHistoryLastDate = (record) => {
        const segment = getHistorySegment(record);
        return (segment.lastDate ??
            segment.last_date ??
            segment.lastFiled ??
            segment.last_filed ??
            segment.completedAt ??
            segment.lastDateString ??
            record.lastDate ??
            record.date ??
            '');
    };
    const getHistoryStatus = (record) => {
        const segment = getHistorySegment(record);
        return String(segment.status ?? record.status ?? selectedAction.status ?? '');
    };
    const getHistoryTitle = (record) => {
        const segment = getHistorySegment(record);
        return String(segment.title ??
            segment.complianceName ??
            segment.name ??
            record.title ??
            record.complianceName ??
            selectedAction.title ??
            `Record ${record._id ?? ''}`);
    };
    const filteredHistory = history.filter(matchesSelectedAction);
    const pendingHistory = filteredHistory.some(record => getHistoryStatus(record).toLowerCase().includes('pending'));
    const showRenewButton = selectedAction.complianceSource !== 'uk' &&
        (String(selectedAction.status ?? '').toLowerCase().includes('pending') || pendingHistory);
    const formatRecordValue = (value, isDate = false) => {
        if (value == null || String(value).trim() === '') {
            return '--';
        }
        if (isDate) {
            return formatDate(String(value));
        }
        return String(value);
    };
    const getHistoryYear = (record) => {
        const segment = getHistorySegment(record);
        const explicitYear = record.year ??
            segment.year ??
            segment.applicableYear ??
            record.yearLabel;
        if (explicitYear) {
            return String(explicitYear);
        }
        const dueDate = String(segment.dueDate ?? record.dueDate ?? record.date ?? selectedAction.date ?? '');
        const parsed = new Date(dueDate);
        if (!Number.isNaN(parsed.getTime())) {
            return String(parsed.getFullYear());
        }
        return '--';
    };
    return (<View style={styles.safeArea}>
        <StatusBar barStyle={colors.mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={colors.surface} />

        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

            <View style={[styles.card, {
                backgroundColor: colors.mode === 'dark' ? colors.cardElevated : colors.surface,
                borderColor: colors.mode === 'dark' ? themePalette.rgba_255_255_255_0_08 : colors.border,
            }]}>
                <View style={styles.cardTitleRow}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>{selectedAction.title}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: badgeStyle.backgroundColor }]}>
                        <Text style={[styles.statusBadgeText, { color: badgeStyle.color }]}>{selectedAction.status}</Text>
                    </View>
                </View>
                
                <View style={styles.metaRow}>
                    <FontAwesome name="calendar" size={12} color={colors.muted} />
                    <Text style={[styles.metaText, { color: colors.muted }]}>{selectedAction.date}</Text>
                </View>
                {selectedAction.companyId ? (<View style={styles.metaRow}>
                    <FontAwesome name="building" size={12} color={colors.muted} />
                    <Text style={[styles.metaText, { color: colors.muted }]}>Company ID: {selectedAction.companyId}</Text>
                </View>) : null}
                {selectedAction.price != null || selectedAction.years != null ? (<View style={styles.metaRow}>
                    <FontAwesome name="tag" size={12} color={colors.muted} />
                    <Text style={[styles.metaText, { color: colors.muted }]}>
                        {selectedAction.price != null ? `Price ${selectedAction.price}` : ''}
                        {selectedAction.price != null && selectedAction.years != null ? ' · ' : ''}
                        {selectedAction.years != null ? `${selectedAction.years} year(s)` : ''}
                    </Text>
                </View>) : null}
            </View>

            <View style={[styles.card, {
                backgroundColor: colors.mode === 'dark' ? colors.cardElevated : colors.surface,
                borderColor: colors.mode === 'dark' ? themePalette.rgba_255_255_255_0_08 : colors.border,
            }]}>
                <Text style={[styles.sectionHeading, { color: colors.text }]}>Action details</Text>
                <View style={styles.detailGrid}>
                    {selectedAction.details.map((detail, index) => (<View key={`${detail.label}-${index}`} style={[styles.detailCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
                        <View style={[styles.detailIcon, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                            <FontAwesome name={detail.icon ?? 'circle'} size={12} color={colors.muted} />
                        </View>
                        <View style={styles.detailContent}>
                            <Text style={[styles.detailLabel, { color: colors.muted }]}>{detail.label}</Text>
                            <Text style={[styles.detailValue, { color: colors.text }]}>{detail.value}</Text>
                        </View>
                    </View>))}
                </View>
            </View>

            <View style={[styles.card, {
                backgroundColor: colors.mode === 'dark' ? colors.cardElevated : colors.surface,
                borderColor: colors.mode === 'dark' ? themePalette.rgba_255_255_255_0_08 : colors.border,
            }]}>
                <View style={styles.sectionHeaderRow}>
                    <Text style={[styles.historyHeading, { color: colors.text }]}>History</Text>
                    <Text style={[styles.historySubtext, { color: colors.muted }]}>Recent Status & Renewal</Text>
                </View>
                <View style={[styles.historyCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
                    <View style={styles.historyFields}>
                        <View style={styles.historyFieldItem}>
                            <Text style={[styles.summaryLabel, { color: colors.muted }]}>Year</Text>
                            <Text style={[styles.summaryValue, { color: colors.text }]}>{selectedAction.year ?? getHistoryYear(selectedAction)}</Text>
                        </View>
                        <View style={styles.historyFieldItem}>
                            <Text style={[styles.summaryLabel, { color: colors.muted }]}>Due Date</Text>
                            <Text style={[styles.summaryValue, { color: colors.text }]}>{selectedAction.dueDate ?? selectedAction.date ?? '--'}</Text>
                        </View>
                        <View style={styles.historyFieldItem}>
                            <Text style={[styles.summaryLabel, { color: colors.muted }]}>Status</Text>
                            <Text style={[styles.summaryValue, { color: colors.text }]}>{capitalizeCompanyName(selectedAction.status)}</Text>
                        </View>
                    </View>
                    {showRenewButton ? (<Pressable style={[styles.renewButton, { backgroundColor: colors.bottomButtonBackground }]} onPress={() => {
                        if (selectedAction.id === 'address')
                            navigation.navigate('AddressRenewal', { selectedAction });
                        else if (selectedAction.id === 'resident')
                            navigation.navigate('RenewCompliance', { selectedAction });
                        else if (selectedAction.id === 'agent_address')
                            navigation.navigate('AddressRenewal', { selectedAction });
                        else if (selectedAction.id === 'itin')
                            navigation.navigate('RenewCompliance', { selectedAction });
                        else if (selectedAction.id === 'annual_filing')
                            navigation.navigate('AnnualFiling');
                        else if (selectedAction.id === 'federal_filing')
                            navigation.navigate('FederalFiling', { selectedAction });
                    }}>
                        <Text style={[styles.renewButtonText, { color: colors.buttonText }]}>Renew Now</Text>
                    </Pressable>) : null}
                </View>
                {historyError ? (<Text style={[styles.errorText, { color: colors.danger }]}>{historyError}</Text>) : null}
                {isHistoryLoading ? (<ActivityIndicator color={colors.accent} style={styles.loadingIndicator} />) : (<View style={styles.historyList}>
                    {filteredHistory.length > 0 ? (filteredHistory.map((record, index) => (<View key={`${String(record.title ?? record.complianceName ?? 'history')}-${index}`} style={[styles.historyItemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <View style={styles.historyItemHeader}>
                            <Text style={[styles.historyItemTitle, { color: colors.text }]}>
                                {capitalizeCompanyName(getHistoryTitle(record))}
                            </Text>
                            <Text style={[styles.historyItemStatus, { color: colors.muted }]}>
                                {capitalizeCompanyName(getHistoryStatus(record)) || 'Unknown'}
                            </Text>
                        </View>
                        <View style={styles.historyItemRow}>
                            <View style={styles.historyItemField}>
                                <Text style={[styles.summaryLabel, { color: colors.muted }]}>Year</Text>
                                <Text style={[styles.historyItemValue, { color: colors.text }]}>{getHistoryYear(record)}</Text>
                            </View>
                            <View style={styles.historyItemField}>
                                <Text style={[styles.summaryLabel, { color: colors.muted }]}>Due Date</Text>
                                <Text style={[styles.historyItemValue, { color: colors.text }]}>{formatRecordValue(getHistoryDueDate(record), true)}</Text>
                            </View>
                            <View style={styles.historyItemField}>
                                <Text style={[styles.summaryLabel, { color: colors.muted }]}>Status</Text>
                                <Text style={[styles.historyItemValue, { color: colors.text }]}>{formatRecordValue(capitalizeCompanyName(getHistoryStatus(record)))}</Text>
                            </View>
                        </View>
                    </View>))) : (<Text style={[styles.historyEmptyText, { color: colors.muted }]}>No compliance history records found.</Text>)}
                </View>)}
            </View>
        </ScrollView>
    </View>);
};
const styles = makeThemeStyles(() => StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    container: {
        paddingHorizontal: s(10),
        paddingBottom: 40,
        paddingTop: 16,
    },
    card: {
        width: '100%',
        alignSelf: 'stretch',
        borderWidth: 1,
        borderRadius: s(16),
        padding: s(14),
        marginBottom: s(14),
    },
    cardTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    cardTitle: {
        fontSize: font.xxl,
        fontWeight: '400',
        flex: 1,
        marginRight: 12,
    },
    cardSubtitle: {
        fontSize: font.base,
        marginBottom: 12,
    },
    statusBadge: {
        borderRadius: 8,
        paddingHorizontal: s(10),
        paddingVertical: 6,
    },
    statusBadgeText: {
        fontSize: font.sm,
        fontWeight: '400',
        textTransform: 'capitalize',
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 6,
    },
    metaText: {
        fontSize: font.base,
    },
    sectionHeading: {
        fontSize: font.lg,
        fontWeight: '400',
        marginBottom: 12,
    },
    detailGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 4,
    },
    detailCard: {
        width: '48%',
        borderWidth: 1,
        borderRadius: s(14),
        padding: s(12),
        marginBottom: s(12),
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    historyHeading: {
        fontSize: font.lg,
        fontWeight: '400',
    },
    historySubtext: {
        fontSize: font.base,
    },
    historyCard: {
        width: '100%',
        borderWidth: 1,
        borderRadius: s(14),
        padding: s(14),
    },
    historyFields: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    historyFieldItem: {
        flex: 1,
        minWidth: '30%',
        paddingVertical: 8,
    },
    historyList: {
        marginTop: 16,
        gap: 12,
    },
    historyItemCard: {
        width: '100%',
        borderWidth: 1,
        borderRadius: s(14),
        padding: s(14),
    },
    historyItemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    historyItemTitle: {
        fontSize: font.lg,
        fontWeight: '400',
    },
    historyItemStatus: {
        fontSize: font.base,
    },
    historyItemRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: 'space-between',
    },
    historyItemField: {
        flex: 1,
        minWidth: '30%',
        paddingVertical: 4,
    },
    historyItemValue: {
        fontSize: font.lg,
        fontWeight: '400',
    },
    historyEmptyText: {
        fontSize: font.md,
        textAlign: 'center',
        marginTop: 14,
    },
    loadingIndicator: {
        marginTop: 18,
    },
    errorText: {
        marginTop: 12,
        fontSize: font.md,
    },
    summaryRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 12,
        marginTop: 16,
    },
    summaryItem: {
        flex: 1,
        minWidth: '30%',
        borderWidth: 1,
        borderColor: themePalette.hex_e2e8f0,
        borderRadius: 12,
        padding: 12,
        backgroundColor: themePalette.hex_f8fafc,
    },
    summaryLabel: {
        fontSize: font.sm,
        fontWeight: '400',
        textTransform: 'capitalize',
        marginBottom: 4,
    },
    summaryValue: {
        fontSize: font.lg,
        fontWeight: '400',
    },
    renewButton: {
        marginTop: 16,
        borderRadius: 999,
        paddingVertical: 12,
        alignItems: 'center',
    },
    renewButtonText: {
        fontSize: font.lg,
        fontWeight: '400',
    },
    detailIcon: {
        width: 32,
        height: 32,
        borderRadius: 10,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    detailContent: {
        flex: 1,
    },
    detailLabel: {
        fontSize: font.sm,
        fontWeight: '400',
        textTransform: 'capitalize',
        marginBottom: 4,
    },
    detailValue: {
        fontSize: font.lg,
        lineHeight: 20,
    },
}));
export default ComplianceHistoryScreen;
