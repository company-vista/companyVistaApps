import { Pressable, StyleSheet } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { useThemeColors } from '../../theme/colors';

function BackButton({ onPress }) {
    const colors = useThemeColors();
    const isDark = colors.mode === 'dark';
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            style={[styles.button, { backgroundColor: isDark ? 'rgba(201, 168, 76, 0.43)' : colors.surface, borderColor: colors.border, borderWidth: isDark ? 0 : 1 }]}
        >
            <FontAwesome name="angle-left" size={28} color={isDark ? '#2c2a23' : colors.text} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        width: 34,
        height: 34,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 17,
    },
});

export default BackButton;
