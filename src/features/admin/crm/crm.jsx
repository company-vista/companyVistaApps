import { useNavigation } from '@react-navigation/native';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font } from '../../../theme/typography';
import { useThemeColors } from '../../../theme/colors';

const withAlpha = (color, alpha = '80') => {
  if (typeof color !== 'string') return color;
  const hex = color.trim();
  return /^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${alpha}` : hex;
};

const CRM_CARDS = [
  { key: 'vista-leads', title: 'Vista Leads', icon: 'people-outline', screen: 'CompanyVistaLeads' },
  // { key: 'add-expense', title: 'Add Expense', icon: 'wallet-outline', screen: 'AdminAddExpense' },
  // { key: 'communication-history', title: 'Communication History', icon: 'chatbubble-ellipses-outline' },
  { key: 'sales-pipeline', title: 'Sales Pipeline', icon: 'funnel-outline' },
  {
    key: 'recent-activity',
    title: 'Recent Activity',    
    icon: 'time-outline',
    screen: 'AdminRecentActivity',
  },
  { key: 'blogs', title: 'Blogs', icon: 'newspaper-outline', screen: 'AdminBlogs' },
];

const CRM = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 16,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
        },
      ]}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.surface }]}
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={21} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>CRM</Text>
      </View>
      <View style={styles.grid}>
        {CRM_CARDS.map(card => (
          <TouchableOpacity
            key={card.key}
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => card.screen && navigation.navigate(card.screen)}>
            <LinearGradient
              colors={[withAlpha(colors.accent), withAlpha(colors.primary)]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardBorder}>
              <View style={styles.cardInner}>
                <Ionicons name={card.icon} size={font.display} color={colors.accent} />
              </View>
            </LinearGradient>
            <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={2}>
              {card.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const makeStyles = colors =>
  StyleSheet.create({
    container: {
      flex: 1,
      padding: 18,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    backButton: {
      width: 38,
      height: 38,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 10,
      marginRight: 10,
    },
    sectionTitle: {
      fontSize: font.base,
      fontWeight: '700',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'nowrap',
      justifyContent: 'space-between',
      columnGap: 8,
      paddingTop: 18,
    },
    card: {
      flex: 1,
      backgroundColor: 'transparent',
      alignItems: 'center',
    },
    cardBorder: {
      width: '100%',
      maxWidth: 76,
      height: 64,
      borderRadius: 12,
      padding: 1,
    },
    cardInner: {
      flex: 1,
      width: '100%',
      borderRadius: 11,
      backgroundColor: colors.mode === 'dark' ? colors.cardHighlight : colors.cardBackground,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 1,
      shadowColor: colors.shadow,
      shadowOpacity: 0.05,
      shadowRadius: 3,
      shadowOffset: { width: 0, height: 1 },
    },
    cardTitle: {
      fontSize: font.xs,
      fontWeight: '600',
      textAlign: 'center',
      marginTop: 4,
      width: '100%',
      minHeight: 24,
    },
  });

export default CRM;
