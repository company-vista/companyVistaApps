import { StyleSheet, View } from 'react-native';
import { s } from '../../../theme/responsive';
import HomeHeroSection from './home/HomeHeroSection';
import ServicesButton from '../screens/hero2card/ServicesButton';
import DashboardOverviewCards from './home/DashboardOverviewCards';
import RecentInvoicesSection from './home/RecentInvoicesSection';
import { useCompanyCompliance } from '../hooks/useCompanyCompliance';
import { useCompanyInvoices } from '../hooks/useCompanyInvoices';
import CompanyVistaReferral from '../../companyVistaReferral/CompanyVistaReferral';


function HomeTabContent({ isLoadingCompanies = false, onCompanySwitcherPress, onAddToCompanyPress, onQuickAccessViewAllPress, onServicesPress, onRegistrationTrackingPress, onCompanyProfilePress, onCompanyOverviewPress, onComplianceOverviewPress, onDocumentsOverviewPress, onBillingOverviewPress, onInvoicePress, onOrderPress, selectedCompany, colors, }) {
  const compliance = useCompanyCompliance(selectedCompany?.id);
  const { invoices } = useCompanyInvoices(selectedCompany?.id);

  return (<View style={styles.container}>
    <HomeHeroSection isLoadingCompanies={isLoadingCompanies} onCompanySwitcherPress={onCompanySwitcherPress} onAddToCompanyPress={onAddToCompanyPress} onOrderPress={onOrderPress ?? onRegistrationTrackingPress} onRegistrationTrackingPress={onRegistrationTrackingPress} onCompanyProfilePress={onCompanyProfilePress} selectedCompany={selectedCompany} />

    <ServicesButton onPress={onServicesPress} onAddCompanyPress={onAddToCompanyPress} />

    <DashboardOverviewCards selectedCompany={selectedCompany} compliance={compliance} invoices={invoices} onCompanyPress={onCompanyOverviewPress} onCompliancePress={onComplianceOverviewPress} onDocumentsPress={onDocumentsOverviewPress} onBillingPress={onBillingOverviewPress} />

    <RecentInvoicesSection selectedCompany={selectedCompany} invoices={invoices} onViewAllPress={onBillingOverviewPress} onInvoicePress={onInvoicePress} />

    <CompanyVistaReferral />
  </View>);
}
const styles = StyleSheet.create({
  container: {
    marginTop: s(14),
  },
});
export default HomeTabContent;
