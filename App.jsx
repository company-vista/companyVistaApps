import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import { APP_FONT } from './src/theme/typography';

// Disable system font scaling globally — 100% pixel-perfect UI on all devices
if (Text.defaultProps == null) Text.defaultProps = {};
Text.defaultProps.allowFontScaling = false;
Text.defaultProps.fontFamily = APP_FONT;
if (TextInput.defaultProps == null) TextInput.defaultProps = {};
TextInput.defaultProps.allowFontScaling = false;
TextInput.defaultProps.fontFamily = APP_FONT;
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast, { type ToastConfig } from 'react-native-toast-message';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FastImage from 'react-native-fast-image';

// Meta SDK Event Logger Import
import { AppEventsLogger } from 'react-native-fbsdk-next';
import { Settings } from 'react-native-fbsdk-next';
import styles from './App.styles';

import RootStack from './src/navigation/RootStack';
import { AdminNotificationsProvider } from './src/features/admin/notifications/context/AdminNotificationsContext';
import PushNotificationsProvider from './src/features/notifications/context/PushNotificationsProvider';
// import logoImage from './src/assets/images/Logo1.png';
import companyLogo from './src/assets/images/newSplashScreens.gif';
// import logoR from './src/assets/images/logoR.png';
import { useAppDispatch, useAppSelector } from './src/store/hooks';
import { restoreAuth } from './src/store/slices/authSlice';
import { store } from './src/store';
import { useResolvedThemeMode, useThemeColors } from './src/theme/colors';

// Toast config ko factory ki tarah rakhte hain kyunki Toast component ke andar
// hooks nahi chal sakte — colors pass karna padta hai. Module-level const me
// theme ke bina sab kuch hardcoded rehta tha, jo dark mode me wrong render hota tha.
function createToastConfig(colors) {
  // Dark mode me theme ka `border` (#33415575) card ke bg ke upar milke almost
  // invisible ho jata tha. Halka white edge card ko surface se alag dikhata hai.
  // Border ab 1px hai (pehle 0.3px tha jo dikh hi nahi raha tha), isliye alpha
  // thoda badhaya taaki dark me visible ho par hard white line na bane.
  const borderColor = colors.mode === 'dark' ? 'rgba(248, 250, 252, 0.28)' : colors.border;
  // Toast bg theme ke hisab se - dark me solid navy (#0F172A), light me white.
  // Pehle colors.surface use hota tha jo dark me translucent (#06080ecb) tha aur
  // background par ghul jaata tha.
  const toastBackground = colors.mode === 'dark' ? '#0F172A' : '#FFFFFF';

  const renderToast = ({ text1, text2 }) => (
    <View style={[styles.toastCard, { backgroundColor: toastBackground, borderColor, borderWidth: 1 }]}>
      <View style={styles.toastContent}>
        <View style={styles.toastTextWrap}>
          <Text style={[styles.toastTitle, { color: colors.text }]}>{text1}</Text>
          {text2 ? <Text style={[styles.toastMessage, { color: colors.muted }]}>{text2}</Text> : null}
        </View>
        <Pressable onPress={() => Toast.hide()} hitSlop={8}>
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
      </View>
    </View>
  );

  const toastConfig: ToastConfig = {
    success: renderToast,
    error: renderToast,
    info: renderToast,
  };
  return toastConfig;
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

function AppContent() {
  const dispatch = useAppDispatch();
  const { isRestoring } = useAppSelector(state => state.auth);
  const isDarkMode = useResolvedThemeMode() === 'dark';
  const colors = useThemeColors();
  const [showSplash, setShowSplash] = useState(true);

  // appThemes module-level object hai, to same mode par `colors` ki identity
  // stable rehti hai — config har render pe nahi banega, sirf theme switch par.
  const toastConfig = useMemo(() => createToastConfig(colors), [colors]);

  useEffect(() => {
    dispatch(restoreAuth());
  }, [dispatch]);

  // Meta SDK App Open / Install Event Logging
  useEffect(() => {
    Settings.initializeSDK();
    Settings.setAdvertiserTrackingEnabled(true);
    AppEventsLogger.logEvent('fb_mobile_activate_app');
  }, []);

  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setShowSplash(false);
    }, 3000);

    return () => clearTimeout(splashTimer);
  }, []);

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar
          barStyle={isDarkMode ? 'light-content' : 'dark-content'}
          backgroundColor={colors.background}
        />
        {showSplash || isRestoring ? (
          <SplashScreen colors={colors} isDarkMode={isDarkMode} />
        ) : (
          <PushNotificationsProvider>
            <AdminNotificationsProvider>
              <RootStack />
            </AdminNotificationsProvider>
          </PushNotificationsProvider>
        )}
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 9999, elevation: 9999 }}>
          <Toast config={toastConfig} position="bottom" bottomOffset={80} />
        </View>
      </View>
    </SafeAreaProvider>
  );
}

function SplashScreen({ colors, isDarkMode }) {
  const spinValue = useRef(new Animated.Value(0)).current;
  const pulseValue = useRef(new Animated.Value(0)).current;
  const logoRise = useRef(new Animated.Value(0)).current;
  const textRise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(logoRise, {
      toValue: 1,
      duration: 1200,
      delay: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [logoRise]);

  // Logo ke baad text bhi niche se upar aaye — same motion, thoda late
  // (stagger) taaki dono ek saath na lagein.
  useEffect(() => {
    Animated.timing(textRise, {
      toValue: 1,
      duration: 1200,
      delay: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [textRise]);

  useEffect(() => {
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 25000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.timing(pulseValue, {
        toValue: 1,
        duration: 8000,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      })
    ).start();
  }, [spinValue, pulseValue]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const pulseScale = pulseValue.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.7, 2.2, 2.2],
  });

  const pulseOpacity = pulseValue.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.9, 0, 0],
  });

  const logoTranslateY = logoRise.interpolate({
    inputRange: [0, 1],
    outputRange: [40, 0],
  });

  const textTranslateY = textRise.interpolate({
    inputRange: [0, 1],
    outputRange: [40, 0],
  });

  return (
    <View style={[styles.splashScreen, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />

      <View style={styles.splashContent}>
        <Animated.View
          style={[
            styles.globeContainer,
            {
              transform: [{ translateY: logoTranslateY }],
              opacity: logoRise,
            },
          ]}>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                transform: [{ scale: pulseScale }],
                opacity: pulseOpacity,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.orbitalRing,
              {
                transform: [{ rotate: spin }],
              },
            ]}
          />
          <View style={styles.glowHalo} />
          <FastImage
            source={companyLogo}
            style={styles.globeImage}
            resizeMode={FastImage.resizeMode.contain}
          />
        </Animated.View>

        <Animated.Text
          style={[
            styles.companyName,
            {
              transform: [{ translateY: textTranslateY }],
              opacity: textRise,
            },
          ]}>
          Company Vista Inc
        </Animated.Text>
        <Animated.Text
          style={[
            styles.companyTagline,
            {
              transform: [{ translateY: textTranslateY }],
              opacity: textRise,
            },
          ]}>
          --a Koshika company--
        </Animated.Text>
      </View>
    </View>
  );
}

export default App;