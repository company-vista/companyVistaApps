import { Pressable, StyleSheet, Text, View } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import AnimatedAppear from '../../../../components/AnimatedAppear';
import { capitalizeCompanyName } from '../../../../constants/convertFirstChar';
import { font } from '../../../../theme/typography';
import { s } from '../../../../theme/responsive';
import { themePalette } from '../../../../theme/colors';

function InvoiceCard({ invoice, index, onInvoicePress, colors, palette }) {
    const styles = getStyles(palette);
    const statusColor = invoice.status === 'paid' ? themePalette.hex_16a34a :
        invoice.status === 'partial' ? themePalette.hex_d97706 :
            themePalette.hex_dc2626;

    return (<AnimatedAppear index={index}>
        <View style={[
            styles.invoiceCard,
            {
                backgroundColor: colors.mode === 'dark' ? colors.cardElevated : colors.cardHighlight,
                borderColor: colors.mode === 'dark' ? themePalette.rgba_255_255_255_0_08 : colors.border,
            },
        ]}>
            <View style={styles.invoiceTopRow}>
                <View style={styles.invoiceIcon}>
                    <FontAwesome name="building-o" size={22} color={palette.iconColor} />
                </View>
                <View style={styles.invoiceCopy}>
                    <Text style={styles.invoiceId}>{invoice.id}</Text>
                    <Text style={styles.invoiceCompany}>{capitalizeCompanyName(invoice.company)}</Text>
                </View>
                <Text style={styles.amount}>{invoice.amount}</Text>
            </View>

            <View style={[styles.invoiceDivider, { backgroundColor: colors.border }]} />

            <View style={styles.invoiceBottomRow}>
                <View style={styles.invoiceBottomLeft}>
                    <View style={styles.metaRow}>
                        <FontAwesome name="calendar" size={13} color={palette.accentText} />
                        <Text style={styles.metaText}>Created: {invoice.created}</Text>
                    </View>
                    <View style={styles.metaRow}>
                        <FontAwesome name="calendar" size={13} color={palette.accentText} />
                        <Text style={[
                            styles.metaText,
                            invoice.status === 'unpaid' || invoice.status === 'overdue' ? styles.overdueDueText : styles.paidDueText,
                        ]}>
                            Due Date: {invoice.due}
                        </Text>
                    </View>
                </View>
                <View style={styles.invoiceBottomRight}>
                    <Pressable onPress={() => onInvoicePress?.(invoice.raw)} style={styles.actionButton}>
                        <FontAwesome name="eye" size={15} color={palette.iconColor} />
                    </Pressable>
                    {invoice.status === 'unpaid' || invoice.status === 'overdue' ? (<Pressable onPress={() => onInvoicePress?.(invoice.raw)} style={[styles.statusPill, { backgroundColor: invoice.status === 'overdue' ? themePalette.hex_dc2626 : themePalette.hex_16a34a }]}>
                        <Text style={[styles.statusText, { color: themePalette.hex_ffffff }]}>Pay Now</Text>
                    </Pressable>) : (<View style={styles.statusPill}>
                        <Text style={[styles.statusText, { color: statusColor }]}>
                            {invoice.status === 'paid' ? 'Paid' : 'Partial'}
                        </Text>
                    </View>)}
                </View>
            </View>
        </View>
    </AnimatedAppear>);
}

const getStyles = (palette) => StyleSheet.create({
    invoiceCard: {
        borderRadius: 10,
        borderWidth: 0.4,
        minHeight: 120,
        padding: 12,
    },
    invoiceTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    invoiceIcon: {
        alignItems: 'center',
        backgroundColor: palette.iconSurface,
        borderColor: palette.actionBorder,
        borderWidth: 0.4,
        borderRadius: 10,
        height: 38,
        justifyContent: 'center',
        marginRight: 12,
        width: 40,
    },
    invoiceCopy: {
        flex: 1,
    },
    invoiceId: {
        color: palette.primaryText,
        fontSize: font.md,
        fontWeight: '400',
        letterSpacing: 0,
    },
    invoiceCompany: {
        color: palette.primaryText,
        fontSize: font.lg,
        fontWeight: '400',
        marginTop: 4,
    },
    invoiceDivider: {
        height: 1,
        marginVertical: 10,
    },
    invoiceBottomRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
    },
    invoiceBottomLeft: {
        flex: 1,
    },
    invoiceBottomRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    metaRow: {
        alignItems: 'center',
        flexDirection: 'row',
        marginTop: 4,
    },
    metaText: {
        color: palette.dateText,
        fontSize: font.base,
        fontWeight: '400',
        marginLeft: 8,
    },
    overdueDueText: {
        color: palette.dateText,
    },
    paidDueText: {
        color: palette.dateText,
    },
    amount: {
        color: palette.primaryText,
        fontSize: font.xxl,
        fontWeight: '400',
        letterSpacing: 0,
        textAlign: 'right',
    },
    statusPill: {
        borderRadius: 999,
        paddingHorizontal: s(15),
        paddingVertical: 6,
    },
    statusText: {
        fontSize: font.base,
        fontWeight: '600',
    },
    actionButton: {
        alignItems: 'center',
        backgroundColor: palette.actionSurface,
        borderColor: palette.actionBorder,
        borderRadius: 10,
        borderWidth: 0.4,
        height: 31,
        justifyContent: 'center',
        width: 50,
    },
});

export default InvoiceCard;
