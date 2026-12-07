import { useMemo, useState } from 'react';
import { Share, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import AnimatedAppear from '../../../components/AnimatedAppear';
import { ScreenWrapper } from '../../../components/ScreenWrapper';
import { s } from '../../../theme/responsive';
import { useThemeColors, themePalette } from '../../../theme/colors';
import { font } from '../../../theme/typography';
import RegistrationTrackingScreen from './addCompany/RegistrationTrackingScreen';
const quickActions = [
    { id: 'transactions', label: 'Transactions', icon: 'exchange', color: themePalette.hex_0891b2 },
    { id: 'subscription', label: 'Active Services', icon: 'credit-card', color: themePalette.hex_16a34a },
];
const serviceActions = [
    { id: 'subscription', label: 'Active Services', icon: 'credit-card', color: themePalette.hex_16a34a },
    { id: 'requestService', label: 'Request an Add-on Service', icon: 'plus-circle', color: themePalette.hex_0891b2 },
    { id: 'servicesHistory', label: 'Service History', icon: 'history', color: themePalette.hex_7c3aed },
];
const trackingActions = [
    { id: 'registrationTracking', label: 'Registration Tracking', icon: 'map-marker', color: themePalette.hex_0891b2 },
];
const helpAndSupport = [
    { id: 'support', label: 'Support', icon: 'headphones', color: themePalette.hex_0f766e },
    { id: 'inviteFriends', label: 'Invite Friends', icon: 'share-alt', color: themePalette.hex_7c3aed },
    { id: 'followUs', label: 'Follow Us', icon: 'globe', color: themePalette.hex_2563eb },
    { id: 'helpFeedback', label: 'Help & Feedback', icon: 'commenting-o', color: themePalette.hex_ca8a04 },
];
export default function SearchScreen({ route }) {
    const navigation = useNavigation();
    const colors = useThemeColors();
    const [query, setQuery] = useState('');
    const [isRegistrationTrackingOpen, setIsRegistrationTrackingOpen] = useState(false);
    function handleQuickAction(actionId) {
        switch (actionId) {
            case 'transactions':
                navigation.navigate('Transactions', { companyId: route.params?.companyId });
                break;
            case 'subscription':
                navigation.navigate('Home', { pendingHomeAction: 'subscription' });
                break;
        }
    }
    function handleServicePress(serviceId) {
        switch (serviceId) {
            case 'subscription':
                navigation.navigate('Home', { pendingHomeAction: 'subscription' });
                break;
            case 'requestService':
                navigation.navigate('Home', { pendingHomeAction: 'requestService' });
                break;
            case 'servicesHistory':
                navigation.navigate('Home', { pendingHomeAction: 'servicesHistory' });
                break;
        }
    }
    function handleHelpPress(itemId) {
        switch (itemId) {
            case 'support':
                navigation.navigate('Support');
                break;
            case 'inviteFriends':
                Share.share({ message: 'Join me on Company Vista to manage company work in one place.', title: 'Invite Friends' });
                break;
            case 'followUs':
                navigation.navigate('FollowUs');
                break;
            case 'helpFeedback':
                navigation.navigate('HelpFeedback');
                break;
        }
    }
    function handleItemPress(item) {
        if (item.group === 'quick') {
            handleQuickAction(item.id);
            return;
        }
        if (item.group === 'service') {
            handleServicePress(item.id);
            return;
        }
        if (item.group === 'tracking') {
            navigation.setOptions({ headerShown: false });
            setIsRegistrationTrackingOpen(true);
            return;
        }
        handleHelpPress(item.id);
    }
    const allSearchItems = useMemo(() => [
        ...quickActions.map(item => ({ ...item, group: 'quick' })),
        ...serviceActions.map(item => ({ ...item, group: 'service' })),
        ...trackingActions.map(item => ({ ...item, group: 'tracking' })),
        ...helpAndSupport.map(item => ({ ...item, group: 'help' })),
    ], []);
    const filteredItems = useMemo(() => {
        if (!query.trim())
            return allSearchItems;
        const q = query.toLowerCase();
        return allSearchItems.filter(item => item.label.toLowerCase().includes(q));
    }, [query, allSearchItems]);
    if (isRegistrationTrackingOpen) {
        return (<RegistrationTrackingScreen onBackPress={() => {
            setIsRegistrationTrackingOpen(false);
            navigation.setOptions({ headerShown: true });
        }} companyId={route.params?.companyId}/>);
    }
    return (<ScreenWrapper>
      <View style={styles.container}>
        <AnimatedAppear index={0}>
          <View style={[styles.searchInputWrap, { backgroundColor: colors.cardHighlight, borderColor: colors.border }]}>
            <FontAwesome name="search" size={18} color={colors.subtle} style={styles.searchIcon}/>
            <TextInput style={[styles.searchInput, { color: colors.text }]} placeholder="Search..." placeholderTextColor={colors.inputPlaceholder} value={query} onChangeText={setQuery} autoFocus/>
          </View>
        </AnimatedAppear>

        <View style={styles.listContent}>
          <AnimatedAppear index={1}>
            <View style={styles.settingsList}>
              {filteredItems.map((item) => (<TouchableOpacity key={`${item.group}-${item.id}`} style={[styles.settingsRow, { backgroundColor: colors.cardHighlight }]} onPress={() => handleItemPress(item)}>
                  <View style={[styles.settingsIcon, { backgroundColor: `${item.color}15` }]}>
                    <FontAwesome name={item.icon} size={18} color={item.color}/>
                  </View>
                  <Text style={[styles.settingsLabel, { color: colors.text }]}>{item.label}</Text>
                  <FontAwesome name="angle-right" size={18} color={colors.subtle}/>
                </TouchableOpacity>))}
            </View>
          </AnimatedAppear>
        </View>
      </View>
    </ScreenWrapper>);
}
const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    searchInputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        margin: 16,
        marginBottom: 8,
        paddingHorizontal: s(14),
        borderRadius: 12,
    },
    searchIcon: {
        marginRight: 10,
    },
    searchInput: {
        flex: 1,
        height: 50,
        fontSize: font.md,
    },
    settingsList: {
        marginHorizontal: 16,
        gap: 10,
    },
    settingsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: s(14),
        borderRadius: 12,
    },
    settingsIcon: {
        width: 33,
        height: 33,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    settingsLabel: {
        flex: 1,
        fontSize: font.md,
        fontWeight: '400',
    },
    listContent: {
        paddingBottom: 24,
    },
});

