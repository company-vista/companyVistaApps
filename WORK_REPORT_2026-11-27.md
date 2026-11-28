# Work Report — 2026-11-27

**App root:** `C:\Users\LENOVO\Desktop\myApp\companyVistaApps`

## Objective
Client home dashboard aur compliance actions section ko simplify karna, unused code hatana, aur Android hardware-back behavior sahi karna.

## Completed Work

### Home dashboard cards
- `src/features/home/components/home/DashboardOverviewCards.jsx`: 2×2 grid ki jagah **ek row me ek full-width card** kiya.
- Har card ko compact banaya: sirf title, icon, ek important value aur `View details`; EIN, registration date, jurisdiction, quota/progress aur secondary detail rows hataaye.
- Compliance card ab sirf 3 rows dikhata hai: `Agent & Address`, `State Filing`, `Federal Filing` — har row ke saath `StatusPill`; loading me `Loading`.
- Invoice card me `computeBillingTotals(...).totalUSD` ki jagah **latest invoice ka amount uski currency ke saath** dikhaya:
  - `sortInvoicesForDashboard(filterInvoicesForCompany(invoices, selectedCompany?.id))[0]`
  - `formatCurrency(computeInvoiceGrandTotal(latestInvoice), getInvoiceCurrency(latestInvoice))`
  - fallback: `No invoices`
- Isse INR invoice par `0.00` dikhne ki galati fix hui.

### Animations remove
- `src/features/home/components/HomeTabContent.jsx`: `AnimatedAppear` import aur 5 wrappers hataaye; `HomeHeroSection`, `ServicesButton`, `DashboardOverviewCards`, `RecentInvoicesSection`, `CompanyVistaReferral` direct render.
- `src/features/home/components/TabPlaceholder.jsx`: `AnimatedAppear` import aur 2 wrappers hataaye — Compliance Health card aur Compliance Actions list. Bell/FAB/modal jaase interaction animations unchanged.
- Action `Pressable` par `key={action.id}` preserve kiya.

### Compliance actions UI polish
- `src/features/home/components/TabPlaceholder.jsx`: action icon `20 → 18`, chevron-right `16 → 14`.
- `src/features/home/components/TabPlaceholder.styles.js`:
  - `sectionTitleText` aur `sectionTitle`: `font.lg → font.base`, weight `700`, heading chota aur bold.
  - `mainCard`: `borderRadius: s(14)`, padding `s(14)`, marginBottom `s(10)`.
  - `iconWrap`: `s(40)` square, `borderRadius: s(12)`.
  - `badgeWrap`: compact padding, pill radius `999`; `badgeText`/`renewButtonText`: `font.small`, weight `700`.
  - `arrowIcon`: sirf `marginLeft`; purana padding/border hataaya.
  - `renewButton`: compact padding aur `alignSelf: 'stretch'` hataaya.
  - `divider`: margin `s(10)`.

### Services button spacing
- `src/features/home/screens/hero2card/ServicesButton.jsx`: `justifyContent: 'center' → 'flex-start'`, `paddingHorizontal: s(8) → s(12)`.

### Android hardware back
- `src/features/home/screens/HomeScreen.jsx`: purana document-only handler replace karke comprehensive overlay handler add kiya.
- Cover kiya gaya: services, explore services, services history, subscription, documents, invoices, order/quote flow, manage tabs, support, menus/sheets/modals.
- Koi overlay na ho to `return false` taaki system default back kaam kare.

### Unused files cleanup
- 24 unused files delete kiye (≈3.8k lines):
  - `src/features/home/components/home/PromotionCard.jsx`
  - `src/components/skeletons/Compliances.jsx`, `HomeScreen.jsx`, `InvoiceScreen.jsx`
  - `src/features/admin/profile/components/AccountActionsSection.jsx`, `AccountSecuritySection.jsx`
  - `src/features/admin/services/components/AdminBankAccount.jsx`
  - `src/features/auth/jurisdictionAdvisor/BestForStaffingScreen.jsx`
  - `src/features/auth/navigation/types.js`, `src/navigation/types.js`
  - `src/features/auth/screens/LoginScreen.styles.js`, `SignupScreen.styles.js`
  - `src/features/home/api/companyRegistrationApi.js`
  - `src/features/home/components/companyInformationSection/yourOrder/RegistrationProgressScreen.jsx`, `SuccessScreen.jsx`
  - `src/features/home/components/home/ActionRequiredSlider.jsx`, `CompanyServicesSection.jsx`, `ExploreServicesSection.jsx`, `QuickAccessSection.jsx`, `WelcomeCard.jsx`, `WelcomeCard.styles.js`
  - `src/features/home/screens/addCompany/RegisteredAddressScreen.jsx`, `ownershipRadioCard.jsx`
  - `src/features/home/screens/compliances/ComplianceStatusSection.jsx`
- Post-delete grep me in symbols/filenames ka koi reference nahi mila.

## Verification
- `npm run lint`: **0 errors**, 390 pehle se maujood warnings.
- Targeted `git diff` aur `grep` se card changes aur `latestInvoiceAmount` usage verify kiya.
- Commit: `ee4e254` — `client side home screen four card fix` (34 files, 272 insertions, 3814 deletions).

## Notes / Pending
- Working tree me abhi sirf `android/app/build.gradle` modified hai: `versionCode 33 → 34`, `versionName "1.9.4" → "1.9.5"` (uncommitted).
- Android hardware-back ka manual device/emulator test abhi pending hai; lint/static verification ho chuka hai.
- `WORKSHEET_2026-10-13.md` me deleted `ComplianceStatusSection.jsx` ka historical mention hai; doc edit nahi kiya gaya.
