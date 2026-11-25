import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '../../../../theme/colors';
import { makeStyles } from './companyDetailsStyles';

const ScreenShell = ({ children }) => {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {children}
    </View>
  );
};

export default ScreenShell;
