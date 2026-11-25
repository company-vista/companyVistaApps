import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { useThemeColors } from '../../../../theme/colors';
import {
  getStatusToneColors,
  makeStyles,
} from './companyDetailsStyles';

const StatusPill = ({ label, tone = 'gray' }) => {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const toneStyle = getStatusToneColors(tone, colors);
  return (
    <View style={[styles.statusPill, { backgroundColor: toneStyle.backgroundColor }]}>
      <Text style={[styles.statusPillText, { color: toneStyle.color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

export default StatusPill;
