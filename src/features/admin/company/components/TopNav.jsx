import React, { useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useThemeColors } from '../../../../theme/colors';
import { makeStyles } from './companyDetailsStyles';

const TopNav = ({ navigation, title, right }) => {
  const colors = useThemeColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={styles.topNav}>
      <TouchableOpacity
        style={styles.topNavButton}
        onPress={() =>
          navigation.canGoBack()
            ? navigation.goBack()
            : navigation.navigate('AdminHome')
        }
        hitSlop={8}>
        <Ionicons name="arrow-back" size={20} color={colors.text} />
      </TouchableOpacity>
      <Text style={styles.topNavTitle} numberOfLines={1}>
        {title}
      </Text>
      {right || <View style={styles.topNavButton} />}
    </View>
  );
};

export default TopNav;
