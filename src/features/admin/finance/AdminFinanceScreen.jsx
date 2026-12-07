import { font } from '../../../theme/typography';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useThemeColors } from '../../../theme/colors';

const cards = [
  { key: 'invoices', title: 'Invoices', icon: 'document-text-outline' },
  { key: 'estimates', title: 'Estimates', icon: 'receipt-outline' },
  { key: 'payments', title: 'Payment Records', icon: 'card-outline' },
  { key: 'add-expense', title: 'Add Expense', icon: 'wallet-outline' },
  // { key: 'expenses', title: 'Expenses', icon: 'wallet-outline' },
];

const withAlpha = (color, alpha = '80') => {
  if (typeof color !== 'string') return color;
  const hex = color.trim();
  return /^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${alpha}` : hex;
};

const AdminFinanceScreen = ({ showHeader = true }) => {
  const navigation = useNavigation();
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const handlePress = (item) => {
    if (item.key === 'invoices') {
      navigation.navigate('AdminInvoices');
    } else if (item.key === 'payments') {
      navigation.navigate('AdminTransactions');
    } else if (item.key === 'add-expense') {
      navigation.navigate('AdminAddExpense');
    }
  };

  return (
    <View style={[styles.container, { borderColor: `${colors.border}80` }]}>
      {showHeader && (
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Business & Finance
        </Text>
      )}
      <View style={[styles.grid, !showHeader && styles.gridCompact]}>
        {cards.map(item => (
          <TouchableOpacity
            key={item.key}
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => handlePress(item)}>
            <LinearGradient
              colors={[withAlpha(colors.accent), withAlpha(colors.primary)]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardBorder}>
              <View style={styles.cardInner}>
                <Ionicons
                  name={item.icon}
                  size={font.displayMedium}
                  color={colors.accent}
                />
              </View>
            </LinearGradient>
            <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={2}>
              {item.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

export default AdminFinanceScreen;

const makeStyles = colors => StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    borderWidth: 0.4,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: font.base,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'space-between',
    paddingTop: 10,
    columnGap: 8,
  },
  gridCompact: {
    paddingTop: 6,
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
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 4,
    width: '100%',
    minHeight: 24,
  },
});
