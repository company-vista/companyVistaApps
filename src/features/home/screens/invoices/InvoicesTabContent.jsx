import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { useThemeColors, themePalette } from '../../../../theme/colors';
import { font } from '../../../../theme/typography';
import { s } from '../../../../theme/responsive';
import DocumentNotFound from '../../../../components/emptyState/DocumentNotFound';
import { fetchInvoicesForCompany, selectHasLoadedInvoicesForCompany, selectInvoicesForCompany, } from '../../../../store/slices/invoicesSlice';
import { computeInvoiceGrandTotal, filterInvoicesForCompany, formatCurrency, getInvoicePaymentStatus, isInvoiceOverdue, } from '../../utils/dashboardInvoices';
import InvoiceCard from './InvoiceCard';
const HOME_HERO_COLORS = {
    panel: themePalette.hex_0d2137,
    accentBlue: themePalette.hex_85b7eb,
    accentYellow: themePalette.hex_fac775,
    white: themePalette.hex_ffffff,
};
function getInvoicePalette(colors) {
    const isDark = colors.mode === 'dark';
    return {
        primaryText: isDark ? colors.text : HOME_HERO_COLORS.panel,
        accentText: isDark ? HOME_HERO_COLORS.accentBlue : themePalette.hex_2f6fae,
        dateText: isDark ? HOME_HERO_COLORS.accentBlue : themePalette.hex_303b47,
        actionSurface: isDark ? themePalette.hex_183a5c : themePalette.hex_eaf4ff,
        actionBorder: isDark ? themePalette.rgba_133_183_235_0_35 : themePalette.hex_c7dff6,
        iconSurface: isDark ? themePalette.rgba_133_183_235_0_14 : themePalette.hex_eaf4ff,
        iconColor: isDark ? HOME_HERO_COLORS.accentBlue : HOME_HERO_COLORS.panel,
        buttonText: isDark ? HOME_HERO_COLORS.accentBlue : HOME_HERO_COLORS.panel,
        link: isDark ? HOME_HERO_COLORS.accentYellow : themePalette.hex_9a640f,
    };
}
function getStringValue(...values) {
    const value = values.find(candidate => (typeof candidate === 'string' && candidate.trim().length > 0));
    return typeof value === 'string' ? value.trim() : '';
}
function getNestedRecord(value) {
    return value && typeof value === 'object' && !Array.isArray(value)
        ? value
        : undefined;
}
function formatDate(value) {
    const rawDate = getStringValue(value);
    if (!rawDate) {
        return 'N/A';
    }
    const date = new Date(rawDate);
    if (Number.isNaN(date.getTime())) {
        return rawDate;
    }
    return date.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}
function normalizeCompanyId(value) {
    if (typeof value === 'string' || typeof value === 'number') {
        return String(value).trim();
    }
    const record = getNestedRecord(value);
    return getStringValue(record?._id, record?.id);
}
function getInvoiceCompany(invoice) {
    const company = getNestedRecord(invoice.company) ??
        getNestedRecord(invoice.companyId) ??
        getNestedRecord(invoice.clientCompany) ??
        getNestedRecord(invoice.client);
    return {
        id: getStringValue(normalizeCompanyId(invoice.companyId), normalizeCompanyId(invoice.company), normalizeCompanyId(invoice.clientCompanyId), normalizeCompanyId(invoice.clientCompany), normalizeCompanyId(invoice.clientId), normalizeCompanyId(company), company?._id, company?.id),
        name: getStringValue(invoice.companyName, invoice.businessName, invoice.clientCompanyName, company?.companyName, company?.businessName, company?.legalName, company?.name),
    };
}
function getInvoiceAmount(invoice) {
    return computeInvoiceGrandTotal(invoice);
}
function getInvoiceStatus(invoice) {
    const paymentStatus = getInvoicePaymentStatus(invoice);
    if (paymentStatus === 'paid') {
        return 'paid';
    }
    if (isInvoiceOverdue(invoice)) {
        return 'overdue';
    }
    if (paymentStatus === 'partial') {
        return 'partial';
    }
    return 'unpaid';
}
function mapInvoice(invoice) {
    const invoiceCompany = getInvoiceCompany(invoice);
    const status = getInvoiceStatus(invoice);
    const currency = (getStringValue(invoice.currency, invoice.currencyCode) || 'USD').toUpperCase();
    const amountValue = getInvoiceAmount(invoice);
    const rawDate = getStringValue(invoice.createdAt ?? invoice.created_at ?? invoice.invoiceDate);
    const parsedDate = new Date(rawDate);
    const createdTs = Number.isNaN(parsedDate.getTime()) ? 0 : parsedDate.getTime();
    return {
        amount: formatCurrency(amountValue, currency),
        amountValue,
        company: invoiceCompany.name || 'Company',
        created: formatDate(rawDate),
        createdTs,
        due: formatDate(invoice.dueDate ?? invoice.due ?? invoice.due_at),
        id: getStringValue(invoice.invoiceNumber, invoice.invoiceNo, invoice.number, invoice._id, invoice.id) || 'Invoice',
        raw: invoice,
        status,
        statusText: status === 'paid' ? 'Fully Paid' : status === 'partial' ? 'Partially Paid' : status === 'overdue' ? 'Overdue' : 'Pay Now',
    };
}
const SORT_OPTIONS = [
    { label: 'New', value: 'newest' },
    { label: 'Old', value: 'oldest' },
    { label: 'High to Low', value: 'amountHigh' },
    { label: 'Low to High', value: 'amountLow' },
];
function BillingTabContent({ onInvoicePress, selectedCompany }) {
    const colors = useThemeColors();
    const palette = getInvoicePalette(colors);
    const styles = getStyles(colors);
    const dispatch = useAppDispatch();
    const token = useAppSelector(state => state.auth.token);
    const isLoading = useAppSelector(state => state.invoices.isLoading);
    const errorMessage = useAppSelector(state => state.invoices.errorMessage);
    const apiInvoices = useAppSelector(state => selectInvoicesForCompany(state, selectedCompany?.id));
    const hasLoadedInvoices = useAppSelector(state => selectHasLoadedInvoicesForCompany(state, selectedCompany?.id));
    const [searchQuery, setSearchQuery] = useState('');
    const [sortOption, setSortOption] = useState('newest');
    const [isSortOpen, setIsSortOpen] = useState(false);
    const visibleApiInvoices = useMemo(
        () => filterInvoicesForCompany(apiInvoices, selectedCompany?.id),
        [apiInvoices, selectedCompany?.id]
    );
    const invoices = useMemo(() => {
        const mapped = visibleApiInvoices.map(mapInvoice);
        const query = searchQuery.trim();
        let filtered = mapped;
        if (query) {
            const digitsOnly = query.replace(/[^0-9.]/g, '');
            filtered = mapped.filter(inv => {
                const lastFour = inv.id.replace(/\D/g, '').slice(-4);
                if (lastFour === query.replace(/\D/g, '')) {
                    return true;
                }
                const amountOnly = inv.amount.replace(/[^0-9.]/g, '');
                if (digitsOnly && amountOnly.includes(digitsOnly)) {
                    return true;
                }
                return false;
            });
        }
        return [...filtered].sort((a, b) => {
            if (sortOption === 'oldest') {
                return a.createdTs - b.createdTs;
            }
            if (sortOption === 'amountHigh') {
                return b.amountValue - a.amountValue;
            }
            if (sortOption === 'amountLow') {
                return a.amountValue - b.amountValue;
            }
            return b.createdTs - a.createdTs;
        });
    }, [visibleApiInvoices, searchQuery, sortOption]);
    useEffect(() => {
        if (!selectedCompany?.id || !token || hasLoadedInvoices) {
            return;
        }
        dispatch(fetchInvoicesForCompany({ companyId: selectedCompany.id, token }));
    }, [dispatch, hasLoadedInvoices, selectedCompany?.id, token]);
    return (<View style={styles.container}>


        <View style={styles.searchRow}>
            <View style={[
                styles.searchBox,
                {
                    backgroundColor: colors.mode === 'dark' ? colors.cardElevated : colors.cardHighlight,
                    borderColor: colors.mode === 'dark' ? themePalette.rgba_255_255_255_0_08 : colors.border,
                },
            ]}>
                <FontAwesome name="search" size={17} color={palette.accentText} />
                <TextInput editable={!isLoading} placeholder="Search by invoice no. or amount" placeholderTextColor={colors.muted} value={searchQuery} onChangeText={setSearchQuery} style={styles.searchInput} />
            </View>
            <View style={styles.sortRow}>
                <Pressable onPress={() => setIsSortOpen(prev => !prev)} style={styles.sortDropdown} accessibilityRole="button" accessibilityLabel="Sort invoices" accessibilityState={{ expanded: isSortOpen }}>
                    <FontAwesome name="filter" size={18} color={isSortOpen || sortOption !== 'newest' ? palette.link : colors.muted} />
                </Pressable>
                {isSortOpen ? (<View style={[styles.sortDropdownList, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    {SORT_OPTIONS.map(option => (
                        <Pressable key={option.value} onPress={() => {
                            setSortOption(option.value);
                            setIsSortOpen(false);
                        }} style={styles.sortDropdownItem}>
                            <Text style={[styles.sortDropdownItemText, sortOption === option.value ? styles.sortDropdownItemTextSelected : null]}>
                                {option.label}
                            </Text>
                            {sortOption === option.value ? <FontAwesome name="check" size={14} color={palette.accentText} /> : null}
                        </Pressable>))}
                </View>) : null}
            </View>
        </View>

        <View style={styles.invoiceList}>
            {!isLoading && errorMessage ? (<Text style={[styles.stateText, { color: colors.danger }]}>
                {errorMessage}
            </Text>) : null}
            {!isLoading && !errorMessage && !selectedCompany?.id ? (<View style={styles.emptyState}>
                <DocumentNotFound subtitle="Not found." />
            </View>) : null}
            {!isLoading && !errorMessage && selectedCompany?.id && invoices.length === 0 ? (<View style={styles.emptyState}>
                <DocumentNotFound subtitle="No invoices found." />
            </View>) : null}
            {!isLoading && invoices.map((invoice, index) => (
                <InvoiceCard
                    key={invoice.id}
                    invoice={invoice}
                    index={index}
                    onInvoicePress={onInvoicePress}
                    colors={colors}
                    palette={palette}
                />
            ))}
        </View>
    </View>);
}
const getStyles = (colors) => {
    const palette = getInvoicePalette(colors);
    return StyleSheet.create({
        container: {
            paddingTop: 1,
            marginHorizontal: s(4),
        },
        searchRow: {
            alignItems: 'center',
            flexDirection: 'row',
            gap: s(8),
            marginTop: s(2),
        },
        searchBox: {
            alignItems: 'center',
            borderRadius: 10,
            borderWidth: 0.4,
            flex: 1,
            flexDirection: 'row',
            height: 48,
            paddingHorizontal: s(14),
        },
        searchInput: {
            color: palette.primaryText,
            flex: 1,
            fontSize: font.lg,
            fontWeight: '400',
            marginLeft: 12,
            padding: 0,
        },
        sortRow: {
            alignItems: 'center',
            backgroundColor: colors.mode === 'dark' ? colors.cardElevated : colors.cardHighlight,
            borderColor: colors.mode === 'dark' ? themePalette.rgba_255_255_255_0_08 : colors.border,
            borderRadius: 10,
            borderWidth: 0.4,
            flexDirection: 'row',
            height: 50,
            justifyContent: 'center',
            position: 'relative',
            width: 48,
        },
        sortDropdown: {
            alignItems: 'center',
            flex: 1,
            justifyContent: 'center',
        },
        sortDropdownList: {
            position: 'absolute',
            right: 0,
            top: 56,
            zIndex: 20,
            elevation: 6,
            minWidth: 190,
            borderWidth: 0.4,
            borderRadius: 10,
            overflow: 'hidden',
            paddingVertical: 4,
        },
        sortDropdownItem: {
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 10,
            paddingHorizontal: s(14),
            paddingVertical: 10,
        },
        sortDropdownItemText: {
            color: palette.primaryText,
            fontSize: font.base,
            fontWeight: '400',
        },
        sortDropdownItemTextSelected: {
            color: palette.accentText,
            fontWeight: '600',
        },
        stateText: {
            fontSize: font.md,
            fontWeight: '400',
            lineHeight: 19,
            paddingVertical: 8,
        },
        invoiceList: {
            gap: 12,
            marginTop: 23,
        },
        loadingState: {
            alignItems: 'center',
            gap: 10,
            paddingVertical: 30,
        },
        emptyState: {
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            paddingVertical: 40,
            marginTop: 50
        },
    });
};
export default BillingTabContent;
