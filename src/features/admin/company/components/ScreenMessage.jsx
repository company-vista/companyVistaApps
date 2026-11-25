import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  useThemeColors,
  useResolvedThemeMode,
} from '../../../../theme/colors';
import ScreenShell from './ScreenShell';
import TopNav from './TopNav';
import { makeStyles } from './companyDetailsStyles';

const ScreenMessage = ({ navigation, loading, message, onRetry }) => {
  const colors = useThemeColors();
  const isDark = useResolvedThemeMode() === 'dark';
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <ScreenShell>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.surface}
        translucent
      />
      <TopNav navigation={navigation} title="Company" />
      <View style={styles.centeredState}>
        {loading ? (
          <>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={styles.stateText}>Loading company...</Text>
          </>
        ) : (
          <>
            <Ionicons name="alert-circle-outline" size={40} color={colors.danger} />
            <Text style={styles.errorText}>{message}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScreenShell>
  );
};

export default ScreenMessage;
