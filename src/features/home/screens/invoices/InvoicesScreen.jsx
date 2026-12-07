import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BackButton from '../../../../components/buttons/BackButton';
import { useThemeColors } from '../../../../theme/colors';
import { font } from '../../../../theme/typography';
import { s } from '../../../../theme/responsive';
import BillingTabContent from './InvoicesTabContent';

export default function InvoicesScreen({ selectedCompany, onBackPress, onInvoicePress }) {
    const colors = useThemeColors();
    const safeAreaInsets = useSafeAreaInsets();
    return (<View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.headerArea, { backgroundColor: colors.background, paddingTop: safeAreaInsets.top + 12 }]}>
        <View style={styles.header}>
          <BackButton onPress={onBackPress}/>
          <Text style={[styles.title, { color: colors.text }]}>Invoices</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scrollContent, {
            backgroundColor: colors.background,
            paddingHorizontal: s(12),
            paddingBottom: safeAreaInsets.bottom + 24,
        }]}>
        <BillingTabContent selectedCompany={selectedCompany} onInvoicePress={onInvoicePress}/>
      </ScrollView>
    </View>);
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    scrollContent: { flexGrow: 1 },
    headerArea: {
        paddingHorizontal: s(12),
        paddingBottom: 12,
        marginBottom: 8,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    title: {
        fontSize: font.title,
        fontWeight: '600',
    },
});
