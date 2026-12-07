import { font } from '../../../theme/typography';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useThemeColors } from '../../../theme/colors';

export const QUICK_ACTIONS = [
  { key: 'create-invoice', title: 'Create Invoice', icon: 'document-text-outline' },
  { key: 'add-client', title: 'Clients', icon: 'people-outline' },
  { key: 'crm', title: 'CRM', icon: 'briefcase-outline' },
  // { key: 'record-payment', title: 'Payment record', icon: 'card-outline' },
  { key: 'reminder', title: 'Reminder', icon: 'alarm-outline' },
];

const withAlpha = (color, alpha = '80') => {
  if (typeof color !== 'string') return color;
  const hex = color.trim();
  return /^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${alpha}` : hex;
};

const QuickActions = () => {
  const navigation = useNavigation();
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const handlePress = action => {
    if (action.key === 'create-invoice') {
      navigation.navigate('AdminCreateInvoice');
    } else if (action.key === 'add-client') {
      navigation.navigate('AdminClients');
    } else if (action.key === 'crm') {
      navigation.navigate('AdminCRM');
    } else if (action.key === 'reminder') {
      navigation.navigate('AdminReminders');
    }
  };

  return (
    <View
      style={[
        styles.quickActionsSection,
        { borderColor: `${colors.border}80` },
      ]}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
      <View style={styles.grid}>
        {QUICK_ACTIONS.map(action => (
          <TouchableOpacity
            key={action.key}
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => handlePress(action)}>
            <LinearGradient
              colors={[withAlpha(colors.accent), withAlpha(colors.primary)]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardBorder}>
              <View style={styles.cardInner}>
                <Ionicons
                  name={action.icon}
                  size={font.displayMedium}
                  color={colors.accent}
                />
              </View>
            </LinearGradient>
            <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={2}>
              {action.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

export default QuickActions;

const makeStyles = colors => StyleSheet.create({
  sectionTitle: {
    fontSize: font.base,
    fontWeight: '700',
  },
  quickActionsSection: {
    marginTop: 10,
    borderWidth: 0.4,
    borderRadius: 12,
    padding: 12,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    columnGap: 8,
  },
  card: {
    flex: 1,
    backgroundColor: 'transparent',
    alignItems: 'center',
  },
  cardBorder: {
    width: '100%',
    maxWidth: 76,
    aspectRatio: 1,
    borderRadius: 14,
    padding: 1.5,
  },
  cardInner: {
    flex: 1,
    width: '100%',
    borderRadius: 12.5,
    backgroundColor: colors.mode === 'dark' ? colors.cardHighlight : colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: font.sm,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
    width: '100%',
    minHeight: 24,
  },
});
