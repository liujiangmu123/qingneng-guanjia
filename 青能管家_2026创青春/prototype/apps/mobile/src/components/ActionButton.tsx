import { StyleSheet, Text } from 'react-native';

import { COLORS } from '../theme';
import { PressableScale } from './PressableScale';

export function ActionButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'soft' | 'outline';
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      scaleTo={0.96}
      style={[
        styles.button,
        variant === 'soft' && styles.buttonSoft,
        variant === 'outline' && styles.buttonOutline,
        disabled && styles.buttonDisabled,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          variant === 'soft' && styles.buttonSoftText,
          variant === 'outline' && styles.buttonOutlineText,
          disabled && styles.buttonDisabledText,
        ]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: 17,
    borderRadius: 14,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
  },
  buttonSoft: {
    minHeight: 38,
    borderRadius: 12,
    backgroundColor: COLORS.lime,
  },
  buttonSoftText: {
    color: COLORS.dark,
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.green,
  },
  buttonOutlineText: {
    color: COLORS.green,
  },
  buttonDisabled: {
    backgroundColor: '#E3EAE6',
  },
  buttonDisabledText: {
    color: COLORS.muted,
  },
});
