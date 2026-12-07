import { font } from '../../../theme/typography';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useThemeColors } from '../../../theme/colors';

const services = [
  { key: 'change-requests', title: 'Change Requests', icon: 'document-text-outline' },
  { key: 'services', title: 'Services Requests', icon: 'briefcase-outline' },
  { key: 'itin-apps', title: 'ITIN Apps', icon: 'card-outline' },
  { key: 'compliance', title: 'Compliance', icon: 'checkmark-done-circle-outline' },
];

const withAlpha = (color, alpha = '80') => {
  if (typeof color !== 'string') return color;
  const hex = color.trim();
  return /^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${alpha}` : hex;
};

const AdminServicesSection = () => {
  const navigation = useNavigation();
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const handlePress = key => {
    if (key === 'change-requests') {
      navigation.navigate('AdminChangeRequests');
    } else if (key === 'services') {
      navigation.navigate('AdminServiceRequests');
    } else if (key === 'itin-apps') {
      navigation.navigate('AdminItin');
    } else if (key === 'compliance') {
      navigation.navigate('AdminCompliance');
    }
  };

  return (
    <View style={[styles.container, { borderColor: `${colors.border}80` }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Services & Requests
        </Text>
      </View>
      <View style={styles.grid}>
        {services.map(item => (
          <TouchableOpacity
            key={item.key}
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => handlePress(item.key)}>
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

export default AdminServicesSection;

const makeStyles = colors => StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    marginTop: 16,
    marginBottom: 16,
    borderWidth: 0.4,
    borderRadius: 12,
    padding: 12,
  },
  header: {
    paddingBottom: 0,
  },
  headerTitle: {
    fontSize: font.base,
    fontWeight: '700',
    marginBottom: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'space-between',
    paddingTop: 6,
    paddingBottom: 6,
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
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 4,
    width: '100%',
    minHeight: 24,
  },
});
