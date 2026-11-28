import React from 'react';
import { StyleSheet, View } from 'react-native';
import BackButton from './buttons/BackButton';
import { AppLogo } from './AppLogo';
import { s } from '../theme/responsive';

export default function AuthHeader({ onBack, back, trailing, style, logoStyle }) {
  return (
    <View style={[styles.headerRow, style]}>
      {back ?? (onBack ? <BackButton onPress={onBack} /> : null)}
      <AppLogo style={logoStyle} />
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: s(34), marginBottom: s(16) },
});
