import { StyleSheet, Text, View } from 'react-native';

import { APP_NAME, APP_TAGLINE } from '../data/about';
import { COLORS, toneColors } from '../theme';
import type { Scenario } from '../types';
import { PressableScale } from './PressableScale';

export function AppHeader({
  scenario,
  onOpenScenario,
}: {
  scenario: Scenario;
  onOpenScenario: () => void;
}) {
  return (
    <View style={styles.appHeader}>
      <View style={styles.brandLockup}>
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>青</Text>
          <View style={styles.brandSeed} />
        </View>
        <View>
          <Text style={styles.brandName}>{APP_NAME}</Text>
          <Text style={styles.brandTagline}>{APP_TAGLINE}</Text>
        </View>
      </View>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`当前仿真场景：${scenario.name}，点按切换`}
        onPress={onOpenScenario}
        style={styles.scenarioChip}
      >
        <View style={[styles.scenarioDot, { backgroundColor: toneColors(scenario.tone).foreground }]} />
        <Text numberOfLines={1} style={styles.scenarioChipText}>
          {scenario.shortName}
        </Text>
        <Text style={styles.scenarioChevron}>⌄</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  appHeader: {
    minHeight: 68,
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  brandMarkText: {
    color: COLORS.white,
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '900',
  },
  brandSeed: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 8,
    right: 4,
    top: 4,
    backgroundColor: COLORS.lime,
    borderWidth: 2,
    borderColor: COLORS.green,
  },
  brandName: {
    color: COLORS.ink,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  brandTagline: {
    marginTop: 1,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.7,
  },
  scenarioChip: {
    minHeight: 38,
    maxWidth: 126,
    paddingHorizontal: 11,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scenarioDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  scenarioChipText: {
    flexShrink: 1,
    color: COLORS.ink,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  scenarioChevron: {
    color: COLORS.subtle,
    fontSize: 13,
  },
});
