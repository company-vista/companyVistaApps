import React from 'react';
import { Image, StyleSheet } from 'react-native';
import logoImage from '../assets/images/logoR.png';
import logoMarkImage from '../assets/images/onboadingScreenLogo.png';

export function AppLogo({ style, resizeMode = 'contain', ...props }) {
  return <Image source={logoImage} style={[styles.logo, style]} resizeMode={resizeMode} {...props} />;
}

export function AppLogoMark({ style, resizeMode = 'contain', ...props }) {
  return <Image source={logoMarkImage} style={[styles.logoMark, style]} resizeMode={resizeMode} {...props} />;
}

const styles = StyleSheet.create({
  logo: { width: 150, height: 38 },
  logoMark: { width: 42, height: 42, borderRadius: 21 },
});
