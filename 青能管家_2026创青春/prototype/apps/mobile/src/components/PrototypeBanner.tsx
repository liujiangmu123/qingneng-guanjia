import { StyleSheet, Text, View } from 'react-native';

import { SIMULATION_NOTICE } from '../data/about';
import { COLORS } from '../theme';

/** 全局诚实标注：常驻页眉，不可移除。 */
export function PrototypeBanner() {
  return (
    <View accessible accessibilityLabel={SIMULATION_NOTICE} style={styles.prototypeBanner}>
      <View style={styles.prototypeBadge}>
        <Text style={styles.prototypeBadgeText}>原型</Text>
      </View>
      <Text style={styles.prototypeText}>仿真数据 · 未连接真实宿舍电表</Text>
      <View style={styles.offlineDot} />
    </View>
  );
}

const styles = StyleSheet.create({
  prototypeBanner: {
    marginHorizontal: 20,
    marginBottom: 2,
    minHeight: 32,
    paddingHorizontal: 9,
    borderRadius: 10,
    backgroundColor: '#ECF1EE',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  prototypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: COLORS.ink,
  },
  prototypeBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    lineHeight: 13,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  prototypeText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
  },
  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.subtle,
  },
});
