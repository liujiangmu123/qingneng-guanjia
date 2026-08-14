import { StyleSheet, Text, View } from 'react-native';

import { cardShadow, COLORS } from '../theme';
import { PressableScale } from './PressableScale';

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: { key: T; label: string; accessibilityLabel?: string }[];
  value: T;
  onChange: (key: T) => void;
  accessibilityLabel?: string;
}) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={accessibilityLabel} style={styles.segmented}>
      {options.map((item) => {
        const active = value === item.key;
        return (
          <PressableScale
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={item.accessibilityLabel ?? item.label}
            onPress={() => onChange(item.key)}
            style={[styles.segmentButton, active && styles.segmentButtonActive]}
          >
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
              {item.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: {
    marginBottom: 16,
    padding: 4,
    borderRadius: 15,
    backgroundColor: '#E7EDE9',
    flexDirection: 'row',
    gap: 4,
  },
  segmentButton: {
    flex: 1,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonActive: {
    backgroundColor: COLORS.surface,
    ...cardShadow,
  },
  segmentText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: COLORS.ink,
    fontWeight: '900',
  },
});
