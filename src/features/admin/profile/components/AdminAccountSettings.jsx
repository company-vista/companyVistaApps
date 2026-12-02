import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';
import { font } from '../../../../theme/typography';
import { s } from '../../../../theme/responsive';
import { useResolvedThemeMode, useThemeColors } from '../../../../theme/colors';

const AdminAccountSettings = () => {
  const navigation = useNavigation();
  const colors = useThemeColors();
  const effectiveMode = useResolvedThemeMode();
  const isDark = effectiveMode === 'dark';
  const cardBackground = isDark ? colors.cardElevated : colors.cardHighlight;
  const rowBorderStyle = { borderTopWidth: 1, borderTopColor: colors.border };

  const accountItems = [
    {
      key: 'appearance',
      title: 'Appearance',
      subtitle: `${isDark ? 'Dark' : 'Light'} mode · tap to change`,
      icon: isDark ? 'moon-o' : 'sun-o',
      onPress: () => navigation.navigate('AdminSettings'),
    },
    {
      key: 'settings',
      title: 'Settings',
      subtitle: 'Security, notifications & policies',
      icon: 'cog',
      onPress: () => navigation.navigate('AdminSettings'),
    },
    {
      key: 'deactivate',
      title: 'Deactivate Account',
      subtitle: 'Temporarily disable your account',
      icon: 'pause-circle',
      onPress: () => navigation.navigate('DeactivateAccount'),
    },
    {
      key: 'delete',
      title: 'Delete Account',
      subtitle: 'Permanently delete your account',
      icon: 'trash-o',
      onPress: () => navigation.navigate('DeleteAccount'),
    },
  ];

  return (
    <View style={[styles.detailsCard, { backgroundColor: cardBackground }]}>
      <Text style={[styles.sectionTitle, { color: colors.muted }]}>
        Account
      </Text>
      {accountItems.map((item, index) => (
        <Pressable
          key={item.key}
          onPress={item.onPress}
          accessibilityRole="button"
          style={[styles.detailRow, index > 0 && rowBorderStyle]}>
          <View
            style={[
              styles.detailIcon,
              { backgroundColor: colors.cardHighlight },
            ]}>
            <FontAwesome name={item.icon} size={17} color={colors.accent} />
          </View>
          <View style={styles.detailCopy}>
            <Text style={[styles.detailLabel, { color: colors.text }]}>
              {item.title}
            </Text>
            <Text style={[styles.detailValue, { color: colors.subtle }]}>
              {item.subtitle}
            </Text>
          </View>
          <FontAwesome name="angle-right" size={20} color={colors.muted} />
        </Pressable>
      ))}
    </View>
  );
};

export default AdminAccountSettings;

const styles = StyleSheet.create({
  detailsCard: {
    borderRadius: 18,
    marginTop: s(16),
    paddingHorizontal: s(10),
    paddingTop: s(16),
    paddingBottom: s(4),
  },
  sectionTitle: {
    fontSize: font.lg,
    fontWeight: '400',
    marginBottom: s(4),
  },
  detailRow: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(14),
    paddingVertical: s(12),
  },
  detailIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  detailCopy: { flex: 1 },
  detailLabel: {
    fontSize: font.sm,
    fontWeight: '400',
  },
  detailValue: {
    fontSize: font.md,
    fontWeight: '400',
    marginTop: s(4),
  },
});
