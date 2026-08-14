import { StyleSheet, View } from 'react-native';

import { COLORS } from '../theme';

export function ProgressBar({
  value,
  color = COLORS.green,
  label,
}: {
  value: number;
  color?: string;
  label: string;
}) {
  const normalized = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(normalized * 100) }}
      style={styles.progressTrack}
    >
      <View
        style={[
          styles.progressFill,
          { width: `${normalized * 100}%`, backgroundColor: color },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: '#E7ECE9',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
});
