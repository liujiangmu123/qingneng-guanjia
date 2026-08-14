import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS } from '../theme';
import type { TabKey } from '../types';
import { PressableScale } from './PressableScale';

const NAV_ITEMS: { key: TabKey; label: string; glyph: string }[] = [
  { key: 'home', label: '首页', glyph: '⌂' },
  { key: 'insights', label: '洞察', glyph: '↗' },
  { key: 'tasks', label: '低碳', glyph: '✓' },
  { key: 'alerts', label: '提醒', glyph: '!' },
  { key: 'profile', label: '我的', glyph: '●' },
];

export function BottomNav({
  activeTab,
  onChange,
}: {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.navShell, { paddingBottom: Math.max(8, insets.bottom) }]}>
      <View accessibilityRole="tablist" style={styles.bottomNav}>
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.key;
          return (
            <PressableScale
              key={item.key}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: active }}
              hitSlop={4}
              onPress={() => onChange(item.key)}
              pressedOpacity={0.6}
              scaleTo={0.92}
              style={styles.navItem}
            >
              <View style={[styles.navGlyphWrap, active && styles.navGlyphWrapActive]}>
                <Text style={[styles.navGlyph, active && styles.navGlyphActive]}>{item.glyph}</Text>
              </View>
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  navShell: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
  },
  bottomNav: {
    width: '100%',
    maxWidth: 720,
    minHeight: 64,
    alignSelf: 'center',
    paddingTop: 7,
    paddingHorizontal: 8,
    flexDirection: 'row',
  },
  navItem: {
    flex: 1,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  navGlyphWrap: {
    minWidth: 34,
    height: 26,
    paddingHorizontal: 9,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navGlyphWrapActive: {
    backgroundColor: COLORS.greenSoft,
  },
  navGlyph: {
    color: COLORS.subtle,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
  },
  navGlyphActive: {
    color: COLORS.green,
  },
  navLabel: {
    color: COLORS.subtle,
    fontSize: 9,
    lineHeight: 13,
    fontWeight: '600',
  },
  navLabelActive: {
    color: COLORS.greenDark,
    fontWeight: '900',
  },
});
