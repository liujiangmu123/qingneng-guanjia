import { StyleSheet, Text, View } from 'react-native';

import { toneColors } from '../theme';
import type { Tone } from '../types';

export function Tag({ label, tone = 'positive' }: { label: string; tone?: Tone }) {
  const colors = toneColors(tone);
  return (
    <View style={[styles.tag, { backgroundColor: colors.background }]}>
      <View style={[styles.tagDot, { backgroundColor: colors.foreground }]} />
      <Text style={[styles.tagText, { color: colors.foreground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    minHeight: 24,
    paddingHorizontal: 8,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tagDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  tagText: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '800',
  },
});
