# Work Report — 2026-11-26

**App root:** `C:\Users\LENOVO\Desktop\myApp\companyVistaApps`
**Server root:** `C:\Users\LENOVO\Desktop\companyVista_1.0\newCode\vista-web\vista-server\src`

## Objective
Client aur admin push notifications ko verify/enable karna aur auth/home/compliance/documents screens ke UI issues fix karna.

## Completed Work

### Push notifications
- Client FCM channel `companyvista_notifications_v2` set kiya (HIGH importance, `AndroidCategory.MESSAGE`, sound + vibration) taaki heads-up banner dikhe.
- `src/features/notifications/services/pushNotifications.js`: channel ID aur notification display options update.
- `src/features/notifications/context/PushNotificationsProvider.jsx`: client/admin role ke hisaab se device-token register/unregister, account/role switch handling aur duplicate-call guard (`inFlightRegistrationRef`).
- `src/features/admin/notifications/api/adminNotificationsApi.js`: admin device-token register/unregister APIs add kiye.
- Background handler aur notification-tap navigation verify kiya (`index.js`, `navigationRef.js`).
- Server taraf `pushNotificationService.js` aur `testPushNotification.js` me bhi channel ID `companyvista_notifications_v2` kiya.
- Admin device token DB me registered confirm hua (`admindevicetokens`, role `owner`, platform `android`).
- Local API base: `http://192.168.1.34:5000`.

### Auth / Login
- `LoginScreen.jsx` se "Welcome back" heading aur dono success toasts ka `text2: 'Welcome back!'` hataaya.
- Input borders zyada visible kiye: light `#94A3B8`, dark white `0.25` (email, country-code, phone, password).

### Home dashboard cards
- `DashboardOverviewCards.jsx`: Company, Compliance, Documents, Invoices cards ke fonts badhaaye (title `10 → 12`, value `15 → 17`, detail rows `10 → 11`, pills `9 → 10`, link `9 → 11`).
- Icons, padding aur min-height bhi thode badhaaye taaki cards balanced dikhen.

### Centralized bottom-button color
- `src/theme/colors.js` me naya token `bottomButtonBackground` add kiya: light `#2563EB` (blue), dark `#D4AF37` (gold).
- Ye token ab in sab jagah use hota hai:
  - `TabPlaceholder.jsx` — Renew Now / Retry
  - `ComplianceHistoryScreen.jsx` — Renew Now
  - `yourOrder/*` ke 7 screens — bottom CTAs (OrderDetails, Quote, QuoteBreakdown, Request Changes, Shareholders, Success, PaymentMethod)
  - `PaymentMethodScreen.jsx` — Stripe/Razorpay buttons ko `buttonStyle` se blue
  - `RegistrationTrackingScreen.jsx` — "Pay now to continue registration" (light me blue, text/icon white)
- Color badalna ho to ab sirf `src/theme/colors.js` me ek jagah badalna hoga.

### Documents screen
- `DocumentsScreen.jsx`: horizontal padding `s(12)` se `s(8)` kiya (header aur ScrollView dono me).

## Verification
- `npm run lint`: **0 errors** (420 pehle se maujood warnings).
- Changed files par targeted `npx eslint`: **0 errors**.
- Server files par `node --check`: OK.
- Push channel badla hai — isliye app rebuild/reinstall aur server restart/redeploy zaroori hoga.

## Notes
- Dark mode ka primary/gold button look intentionally same rakha gaya hai; sirf light mode ko blue kiya gaya hai.
- Sensitive JWT/FCM tokens chat me share hue the; unhe aage na share karein.
