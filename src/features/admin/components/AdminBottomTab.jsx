import { font } from '../../../theme/typography';
import React, { useEffect } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useThemeColors } from '../../../theme/colors';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { fetchAdminUnreadMessageCount } from '../../../store/slices/adminMessagesSlice';

const AdminBottomTab = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const colors = useThemeColors();
  const unreadMessageCount = useAppSelector(state => state.adminMessages.unreadCount);
  const token = useAppSelector(state => state.auth.token);
  const dispatch = useAppDispatch();
  const route = useRoute();
  const active = route.name;

  useEffect(() => {
    if (token) dispatch(fetchAdminUnreadMessageCount(token));
  }, [token, active, dispatch]);

  const tabs = [
    { key: 'AdminHome', label: 'Home', icon: 'home-outline', activeIcon: 'home', route: 'AdminHome' },
    { key: 'AdminCompany', label: 'Registered Cos', icon: 'business-outline', activeIcon: 'business', route: 'AdminCompany' },
    { key: 'AdminMessages', label: 'Messages', icon: 'chatbubble-ellipses-outline', activeIcon: 'chatbubble-ellipses', route: 'AdminChatList' },
    { key: 'AdminDocuments', label: 'Documents', icon: 'document-text-outline', activeIcon: 'document-text', route: 'AdminDocuments' },
    { key: 'AdminProfile', label: 'Profile', icon: 'person-outline', activeIcon: 'person', route: 'AdminProfile' },
  ];

  const handlePress = (tab) => {
    if (!tab.route) return;
    if (active === tab.route) return;
    try {
      navigation.navigate(tab.route);
    } catch (e) {
      console.log('AdminBottomTab navigation error:', e);
      Alert.alert('Error', 'Unable to open this screen');
    }
  };

  return (
    <View
      style={[
        styles.bottomNav,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          paddingBottom: insets.bottom || 0,
        },
      ]}>
      <View style={styles.navInner}>
        {tabs.map(tab => {
          const isActive = active === tab.route;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.navItem}
              activeOpacity={0.7}
              onPress={() => handlePress(tab)}>
              <View style={styles.iconWrap}>
                <Ionicons
                  name={isActive ? tab.activeIcon : tab.icon}
                  size={font.display}
                  color={isActive ? colors.accent : colors.muted}
                />
                {tab.route === 'AdminChatList' && unreadMessageCount > 0 ? (
                  <View style={[styles.badge, { backgroundColor: colors.danger }]}>
                    <Text style={[styles.badgeText, { color: colors.textOnDark }]}>
                      {unreadMessageCount > 9 ? '9+' : unreadMessageCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[
                  styles.navText,
                  {
                    color: isActive
                      ? colors.text
                      : colors.mode === 'dark'
                        ? colors.muted
                        : colors.palette.hex_4b5563,
                  },
                  isActive && styles.activeNavText,
                ]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export default AdminBottomTab;

const styles = StyleSheet.create({
  bottomNav: {
    borderTopWidth: 2,
  },
  navInner: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 9,
    paddingBottom: 16,
  },
  navItem: {
    alignItems: 'center',
  },
  iconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: font.tiny,
    fontWeight: '800',
  },
  navText: {
    fontSize: font.xs,
    marginTop: 6,
    fontWeight: '500',
  },
  activeNavText: {
    fontWeight: '700',
  },
});
