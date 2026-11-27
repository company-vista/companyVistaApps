import { Pressable, StyleSheet, Text, View } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { useThemeColors, themePalette, makeThemeStyles } from '../../../../theme/colors';
import { font } from '../../../../theme/typography';
import { s } from '../../../../theme/responsive';
import { computeInvoiceGrandTotal, filterInvoicesForCompany, formatCurrency, getInvoiceCurrency, getStringValue, sortInvoicesForDashboard, } from '../../utils/dashboardInvoices';

const COMPLIANCE_ITEMS = [
    { key: 'Agent & Address', label: 'Agent & Address' },
    { key: 'State Filing', label: 'State Filing' },
    { key: 'Federal Filing', label: 'Federal Filing' },
];

function getComplianceStatusMeta(value) {
    const status = getStringValue(value).toLowerCase();
    if (!status) {
        return { label: 'N/A', tone: 'neutral' };
    }
    if (status.includes('expired') || status.includes('overdue') || status.includes('missing') || status.includes('not filed')) {
        return { label: status.includes('not filed') ? 'Not Filed' : 'Expired', tone: 'red' };
    }
    if (status.includes('expiring') || status.includes('pending') || status.includes('due soon') || status.includes('processing') || status.includes('in progress')) {
        return { label: status.includes('expiring') ? 'Expiring' : 'Pending', tone: 'amber' };
    }
    if (status.includes('active')) {
        return { label: 'Active', tone: 'green' };
    }
    if (status.includes('complete') || status.includes('filed') || status.includes('verified')) {
        return { label: 'Completed', tone: 'green' };
    }
    if (status.includes('managed') || status.includes('client')) {
        return { label: 'Managed', tone: 'green' };
    }
    return { label: getStringValue(value), tone: 'neutral' };
}

function getCompanyStatusMeta(company) {
    const rawStatus = getStringValue(company?.registrationStatus, company?.raw?.registrationStatus).toLowerCase();
    if (rawStatus === 'active' || rawStatus === 'delivered' || rawStatus === 'completed') {
        return { label: 'Active', tone: 'green' };
    }
    if (rawStatus === 'inactive' || rawStatus === 'rejected') {
        return { label: rawStatus === 'rejected' ? 'Rejected' : 'Inactive', tone: 'red' };
    }
    if (rawStatus) {
        return { label: 'In Progress', tone: 'amber' };
    }
    if (getStringValue(company?.status).toLowerCase() === 'active') {
        return { label: 'Active', tone: 'green' };
    }
    return { label: 'In Progress', tone: 'amber' };
}

function StatusPill({ label, tone, colors, isLight }) {
    const toneStyles = {
        green: {
            backgroundColor: isLight ? themePalette.hex_ecfdf5 : themePalette.rgba_52_211_153_0_18,
            color: isLight ? themePalette.hex_16a34a : themePalette.hex_34d399,
        },
        amber: {
            backgroundColor: isLight ? themePalette.hex_fef3c7 : themePalette.rgba_245_158_11_0_12,
            color: isLight ? themePalette.hex_b45309 : themePalette.hex_fbbf24,
        },
        red: {
            backgroundColor: isLight ? themePalette.hex_fee2e2 : themePalette.rgba_239_68_68_0_15,
            color: isLight ? themePalette.hex_dc2626 : themePalette.hex_fca5a5,
        },
        neutral: {
            backgroundColor: isLight ? themePalette.hex_f1f5f9 : themePalette.rgba_255_255_255_0_08,
            color: colors.muted,
        },
    };
    const toneStyle = toneStyles[tone] ?? toneStyles.neutral;
    return (<View style={[styles.pill, { backgroundColor: toneStyle.backgroundColor }]}>
        <Text style={[styles.pillText, { color: toneStyle.color }]}>{label}</Text>
    </View>);
}

function OverviewCard({ title, icon, accent, onPress, colors, style, children }) {
    return (<Pressable onPress={onPress} style={[styles.card, style, { backgroundColor: colors.cardHighlight ?? colors.surface, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.muted }]}>{title}</Text>
            <View style={[styles.iconWrap, { backgroundColor: accent.background }]}>
                <FontAwesome name={icon} size={s(15)} color={accent.color} />
            </View>
        </View>
        {children}
        <View style={styles.cardLinkRow}>
            <Text style={[styles.cardLink, { color: accent.color }]}>View details</Text>
            <FontAwesome name="chevron-right" size={s(11)} color={accent.color} />
        </View>
    </Pressable>);
}

function DashboardOverviewCards({ selectedCompany, compliance, invoices, onCompanyPress, onCompliancePress, onDocumentsPress, onBillingPress }) {
    const colors = useThemeColors();
    const isLight = colors.mode === 'light';

    const accents = {
        blue: {
            color: isLight ? themePalette.hex_2563eb : themePalette.hex_93c5fd,
            background: isLight ? themePalette.hex_dbeafe : themePalette.rgba_59_130_246_0_15,
        },
        cyan: {
            color: isLight ? themePalette.hex_0891b2 : themePalette.hex_60a5fa,
            background: isLight ? themePalette.hex_e0f2fe : themePalette.rgba_8_145_178_0_1,
        },
        violet: {
            color: isLight ? themePalette.hex_8b5cf6 : themePalette.hex_a78bfa,
            background: isLight ? themePalette.hex_ede9fe : themePalette.rgba_139_92_246_0_15,
        },
        amber: {
            color: isLight ? themePalette.hex_b45309 : themePalette.hex_fbbf24,
            background: isLight ? themePalette.hex_fef3c7 : themePalette.rgba_245_158_11_0_12,
        },
    };

    const companyStatus = getCompanyStatusMeta(selectedCompany);

    const complianceRows = COMPLIANCE_ITEMS.map(item => ({
        ...item,
        meta: compliance?.isLoading
            ? { label: 'Loading', tone: 'neutral' }
            : getComplianceStatusMeta(compliance?.statusesByTitle?.[item.key]),
    }));

    const documentsUsed = Number(selectedCompany?.subscription?.documentsUsed ?? selectedCompany?.raw?.subscription?.documentsUsed) || 0;

    const latestInvoice = sortInvoicesForDashboard(filterInvoicesForCompany(invoices, selectedCompany?.id))[0];
    const latestInvoiceAmount = latestInvoice
        ? formatCurrency(computeInvoiceGrandTotal(latestInvoice), getInvoiceCurrency(latestInvoice))
        : 'No invoices';

    return (<View style={styles.grid}>
        <OverviewCard title="Company" icon="building-o" accent={accents.blue} onPress={onCompanyPress} colors={colors}>
            <Text style={[styles.cardValue, { color: colors.text }]} numberOfLines={1}>{selectedCompany?.name ?? 'No company'}</Text>
            <StatusPill label={companyStatus.label} tone={companyStatus.tone} colors={colors} isLight={isLight} />
        </OverviewCard>

        <OverviewCard title="Compliance" icon="shield" accent={accents.cyan} onPress={onCompliancePress} colors={colors} style={styles.complianceCard}>
            <View style={styles.complianceList}>
                {complianceRows.map(row => (<View key={row.key} style={styles.complianceRow}>
                    <Text style={[styles.complianceLabel, { color: colors.muted }]} numberOfLines={1}>{row.label}</Text>
                    <StatusPill label={row.meta.label} tone={row.meta.tone} colors={colors} isLight={isLight} />
                </View>))}
            </View>
        </OverviewCard>

        <OverviewCard title="Documents" icon="file-text-o" accent={accents.violet} onPress={onDocumentsPress} colors={colors}>
            <Text style={[styles.cardValue, { color: colors.text }]}>{documentsUsed} docs used</Text>
        </OverviewCard>

        <OverviewCard title="Invoices" icon="credit-card" accent={accents.amber} onPress={onBillingPress} colors={colors}>
            <Text style={[styles.cardValue, { color: colors.text }]} numberOfLines={1}>{latestInvoiceAmount}</Text>
        </OverviewCard>
    </View>);
}

const styles = makeThemeStyles(() => StyleSheet.create({
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginTop: s(14),
    },
    card: {
        width: '100%',
        minHeight: s(104),
        borderRadius: s(16),
        borderWidth: 1,
        paddingHorizontal: s(14),
        paddingTop: s(12),
        paddingBottom: s(12),
        marginBottom: s(10),
    },
    complianceCard: {
        minHeight: s(156),
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: s(10),
    },
    cardTitle: {
        fontSize: font.sm,
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    iconWrap: {
        width: s(30),
        height: s(30),
        borderRadius: s(10),
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardValue: {
        fontSize: s(17),
        fontWeight: '700',
        lineHeight: s(22),
        marginBottom: s(6),
    },
    complianceList: {
        gap: s(7),
    },
    complianceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: s(8),
    },
    complianceLabel: {
        flexShrink: 1,
        fontSize: font.small,
        fontWeight: '500',
    },
    pill: {
        alignSelf: 'flex-start',
        borderRadius: s(20),
        paddingHorizontal: s(8),
        paddingVertical: s(3),
    },
    pillText: {
        fontSize: s(10),
        fontWeight: '700',
    },
    cardLinkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: s(4),
        marginTop: s(9),
    },
    cardLink: {
        fontSize: s(11),
        fontWeight: '700',
    },
}));

export default DashboardOverviewCards;
