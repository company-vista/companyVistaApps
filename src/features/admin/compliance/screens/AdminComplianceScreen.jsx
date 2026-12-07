import { font } from '../../../../theme/typography';
import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { s } from '../../../../theme/responsive';
import { useThemeColors, useResolvedThemeMode } from '../../../../theme/colors';

const COMPLIANCE_CARDS = [
  {
    key: 'annual-filing',
    title: 'Annual Filing',
    subtitle: 'Yearly reports & statements',
    icon: 'calendar-outline',
  },
  {
    key: 'federal-filing',
    title: 'Federal Filing',
    subtitle: 'IRS & federal submissions',
    icon: 'document-text-outline',
  },
  {
    key: 'agent-address',
    title: 'Agent & Address',
    subtitle: 'Registered agent details',
    icon: 'business-outline',
  },
  {
    key: 'uk-compliance',
    title: 'UK Compliance',
    subtitle: 'Companies House filings',
    icon: 'globe-outline',
  },
];

const AdminComplianceScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const isDark = useResolvedThemeMode() === 'dark';
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const handlePress = card => {
    navigation.navigate('AdminComplianceRecords', { moduleKey: card.key });
  };

  return (
    <View style={styles.screen}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.surface}
      />
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, s(12)),
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[styles.backButton, { backgroundColor: colors.sheet }]}>
          <Ionicons name="arrow-back" size={21} color={colors.text} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Compliance</Text>
          <Text style={styles.subtitle}>Manage filings and compliance requirements</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: s(24) + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Registrations & Filings</Text>
        <View style={styles.grid}>
          {COMPLIANCE_CARDS.map(card => (
            <Pressable
              key={card.key}
              onPress={() => handlePress(card)}
              accessibilityRole="button"
              accessibilityLabel={card.title}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: colors.cardBackground,
                  borderColor: colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <View style={[styles.iconWrap, { backgroundColor: colors.accentSoft }]}>
                <Ionicons name={card.icon} size={font.displayMedium} color={colors.accent} />
              </View>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {card.title}
              </Text>
              <Text style={styles.cardSubtitle} numberOfLines={2}>
                {card.subtitle}
              </Text>
              <View style={styles.cardFooter}>
                <Text style={styles.cardAction}>Open</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.accent} />
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

export default AdminComplianceScreen;

const makeStyles = colors =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: s(16),
      paddingBottom: s(12),
      borderBottomWidth: 1,
    },
    backButton: {
      width: s(38),
      height: s(38),
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: s(10),
      marginRight: s(10),
    },
    headerCopy: { flex: 1 },
    title: { fontSize: font.xl, fontWeight: '800', color: colors.text },
    subtitle: { fontSize: font.xs, marginTop: s(2), color: colors.muted },
    content: { paddingHorizontal: s(16), paddingTop: s(16) },
    sectionTitle: {
      fontSize: font.sm,
      fontWeight: '700',
      color: colors.text,
      marginBottom: s(12),
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: s(12),
    },
    card: {
      width: '48.5%',
      padding: s(14),
      borderRadius: s(14),
      borderWidth: 0.4,
    },
    iconWrap: {
      width: s(44),
      height: s(44),
      borderRadius: s(12),
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: s(10),
    },
    cardTitle: {
      fontSize: font.base,
      fontWeight: '700',
      color: colors.text,
    },
    cardSubtitle: {
      fontSize: font.xs,
      marginTop: s(4),
      color: colors.muted,
      minHeight: s(28),
    },
    cardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: s(4),
      marginTop: s(10),
    },
    cardAction: {
      fontSize: font.xs,
      fontWeight: '700',
      color: colors.accent,
    },
  });
