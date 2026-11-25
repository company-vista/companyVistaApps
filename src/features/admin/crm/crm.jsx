import { useNavigation } from '@react-navigation/native';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font } from '../../../theme/typography';
import { useThemeColors } from '../../../theme/colors';

const CRM_CARDS = [
  { key: 'vista-leads', title: 'Vista Leads', icon: 'people-outline', screen: 'CompanyVistaLeads' },
  // { key: 'add-expense', title: 'Add Expense', icon: 'wallet-outline', screen: 'AdminAddExpense' },
  { key: 'communication-history', title: 'Communication History', icon: 'chatbubble-ellipses-outline' },
  { key: 'sales-pipeline', title: 'Sales Pipeline', icon: 'funnel-outline' },
  {
    key: 'recent-activity',
    title: 'Recent Activity',    
    icon: 'time-outline',
    screen: 'AdminRecentActivity',
  },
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
            <View
              style={[
                styles.cardIconWrap,
                {
                  backgroundColor: colors.cardHighlight,
                  borderColor: colors.border,
                },
              ]}>
              <Ionicons name={card.icon} size={font.displayMedium} color={colors.accent} />
            </View>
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
      flexWrap: 'wrap',
      columnGap: 20,
      rowGap: 8,
      paddingTop: 18,
    },
    card: {
      width: 64,
      backgroundColor: 'transparent',
      alignItems: 'center',
      marginBottom: 6,
    },
    cardIconWrap: {
      width: 64,
      height: 64,
      borderRadius: 10,
      borderWidth: 1,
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
      width: 64,
      minHeight: 24,
    },
  });

export default CRM;
