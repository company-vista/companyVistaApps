import React, { useMemo } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useThemeColors } from '../../../../theme/colors';

const TransactionEditButton = ({ onPress }) => {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <TouchableOpacity
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel="Edit transaction"
      onPress={onPress}>
      <Ionicons name="create-outline" size={17} color={colors.accent} />
    </TouchableOpacity>
  );
};

export default TransactionEditButton;

const makeStyles = colors => StyleSheet.create({
  button: {
    padding: 4,
  },
});
