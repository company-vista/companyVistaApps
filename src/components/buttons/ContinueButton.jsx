import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useThemeColors } from '../../theme/colors';
import { font } from '../../theme/typography';

export default function ContinueButton({ label = 'Continue →', onPress, disabled = false, loading = false, style, textStyle, rightIcon }) {
    const colors = useThemeColors();
    const isDisabled = disabled || loading;
    return (
        <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.buttonBackground }, isDisabled && styles.disabled, style]}
            onPress={onPress}
            activeOpacity={0.85}
            disabled={isDisabled}
        >
            {loading ? (
                <ActivityIndicator color={colors.buttonText} />
            ) : (
                <>
                    <Text style={[styles.text, { color: colors.buttonText }, label !== 'Continue →' && styles.textBold, textStyle]}>
                        {label}
                    </Text>
                    {rightIcon ? <>{rightIcon}</> : null}
                </>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        borderRadius: 24,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 8,
    },
    disabled: {
        opacity: 0.5,
    },
    text: {
        fontSize: font.base,
        fontWeight: '500',
    },
    textBold: {
        fontSize: font.md,
        fontWeight: '600',
    },
});
