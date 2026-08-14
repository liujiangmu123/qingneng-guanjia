import { StyleSheet, Switch, Text, View } from 'react-native';

import { COLORS } from '../theme';

export function ToggleRow({
  title,
  description,
  value,
  onValueChange,
  accessibilityLabel,
}: {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={styles.toggleCopy}>
        <Text style={styles.toggleTitle}>{title}</Text>
        <Text style={styles.toggleDescription}>{description}</Text>
      </View>
      <Switch
        accessibilityLabel={accessibilityLabel}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#D7DFDB', true: '#83BBA5' }}
        thumbColor={value ? COLORS.green : '#F8FAF9'}
        ios_backgroundColor="#D7DFDB"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  toggleRow: {
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  toggleCopy: {
    flex: 1,
  },
  toggleTitle: {
    color: COLORS.ink,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
  },
  toggleDescription: {
    marginTop: 3,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
  },
});
