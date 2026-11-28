import React from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { AppLogoMark } from '../../../../components/AppLogo';
import styles from '../HomeScreen.styles';
import { capitalizeCompanyName } from '../../../../constants/convertFirstChar';
import { s } from '../../../../theme/responsive';
import { themePalette } from '../../../../theme/colors';

export function HomeHeader({ displayName, notificationCount, bellRotation, onSearchPress, onNotificationPress, colors, }) {
    return (<View style={[styles.header, { backgroundColor: colors.surface, paddingHorizontal: s(18) }]}>
      <AppLogoMark style={styles.avatar} />
      <Text numberOfLines={1} style={[styles.greeting, { color: colors.text }]}>
        Hi, {capitalizeCompanyName(displayName) || 'User'}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Open search" onPress={onSearchPress} style={[styles.headerIcon, { backgroundColor: colors.mode === 'light' ? themePalette.hex_ffffff : themePalette.rgba_255_255_255_0_1, borderRadius: 99 }]}>
         <FontAwesome name="search" size={20} color={colors.text}/>
       </Pressable>
      <Pressable onPress={onNotificationPress} style={[styles.headerIcon, styles.notificationButton, { backgroundColor: colors.mode === 'light' ? themePalette.hex_ffffff : themePalette.rgba_255_255_255_0_1, borderRadius: 99 }]}>
        <Animated.View style={{ transform: [{ rotate: bellRotation }] }}>
          <FontAwesome name="bell-o" size={21} color={colors.text}/>
        </Animated.View>
        {notificationCount > 0 ? (<View style={styles.notificationBadge}>
            <Text style={styles.notificationBadgeText}>
              {notificationCount > 9 ? '9+' : String(notificationCount)}
            </Text>
          </View>) : null}
      </Pressable>
    </View>);
}
