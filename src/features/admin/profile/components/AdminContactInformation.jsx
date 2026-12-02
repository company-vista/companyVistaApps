import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { font } from '../../../../theme/typography';
import { s } from '../../../../theme/responsive';
import { useResolvedThemeMode, useThemeColors } from '../../../../theme/colors';

const AdminContactInformation = ({ user }) => {
  const colors = useThemeColors();
  const effectiveMode = useResolvedThemeMode();
  const isDark = effectiveMode === 'dark';
  const cardBackground = isDark ? colors.cardElevated : colors.cardHighlight;
  const rowBorderStyle = { borderTopWidth: 1, borderTopColor: colors.border };

  const contactItems = [
    { label: 'Email', value: user?.email || 'N/A', icon: 'envelope-o' },
    {
      label: 'Phone',
      value: user?.phone ?? user?.phoneNumber ?? user?.mobile ?? 'N/A',
      icon: 'phone',
    },
    { label: 'Role', value: user?.role || 'Admin', icon: 'user-o' },
  ];

  return (
    <View style={[styles.detailsCard, { backgroundColor: cardBackground }]}>
      <Text style={[styles.sectionTitle, { color: colors.muted }]}>
        Contact information
      </Text>
      {contactItems.map((item, index) => (
        <View
          key={item.label}
          style={[styles.detailRow, index > 0 && rowBorderStyle]}>
          <View
            style={[
              styles.detailIcon,
              { backgroundColor: colors.cardHighlight },
            ]}>
            <FontAwesome name={item.icon} size={17} color={colors.accent} />
          </View>
          <View style={styles.detailCopy}>
            <Text style={[styles.detailLabel, { color: colors.subtle }]}>
              {item.label}
            </Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>
              {item.value}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
};

export default AdminContactInformation;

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
