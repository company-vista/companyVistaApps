import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AuthStack from '../features/auth/navigation/AuthStack';
import MainStack from './MainStack';
import AdminStack from '../features/admin/navigation/AdminStack';
import { useAppSelector } from '../store/hooks';
import { navigationRef } from './navigationRef';
import { useThemeColors } from '../theme/colors';
import { APP_FONT } from '../theme/typography';
const Stack = createNativeStackNavigator();
const linking = {
    prefixes: ['vistaapp://'],
    config: {
        screens: {
            Auth: {
                screens: {
                    EmailVerification: 'verify-email/:token',
                    ResetPassword: {
                        path: 'reset-password/:token',
                        parse: {
                            accountType: value => value === 'admin' ? 'admin' : 'client',
                        },
                    },
                },
            },
        },
    },
};
export default function RootStack() {
    const colors = useThemeColors();
    const appTheme = {
        ...DefaultTheme,
        colors: {
            ...DefaultTheme.colors,
            card: colors.surface,
            background: colors.background,
            text: colors.text,
            border: colors.border,
            primary: colors.accent,
        },
        fonts: {
            regular: { fontFamily: APP_FONT, fontWeight: '400' },
            medium: { fontFamily: APP_FONT, fontWeight: '500' },
            bold: { fontFamily: APP_FONT, fontWeight: '600' },
            heavy: { fontFamily: APP_FONT, fontWeight: '700' },
        },
    };
    const { isAuthenticated, redirectToLogin, isAdmin } = useAppSelector(state => state.auth);
    // Login ke baad role ke hisaab se dashboard decide hoga - admin alag stack par jayega
    const canAccessDashboard = isAuthenticated;
    // Auth screen ka key logout/cold-start par change hota hai taaki AuthStack naya mount ho.
    // Bina key ke React same position ka Stack.Screen reuse kar leta hai aur AuthStack
    // purane route (Onboarding/deep signup) par atak jata hai - Login kabhi nahi khulta.
    return (<NavigationContainer ref={navigationRef} theme={appTheme} linking={linking}>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        {canAccessDashboard ? (<Stack.Screen name={isAdmin ? 'Admin' : 'Main'} component={isAdmin ? AdminStack : MainStack}/>) : (<Stack.Screen key={redirectToLogin ? 'auth-login' : 'auth-onboarding'} name="Auth" component={AuthStack}/>)}
      </Stack.Navigator>
    </NavigationContainer>);
}
