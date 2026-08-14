import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../theme';
import { useReducedMotion } from '../theme/motion';
import type { TrendPoint } from '../types';
import { PressableScale } from './PressableScale';

/** 供读屏软件使用的图表文字描述：合计、峰值与最低点。 */
export function describeTrend(data: TrendPoint[], unit: string): string {
  if (data.length === 0) {
    return '暂无数据';
  }
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let max = data[0];
  let min = data[0];
  for (const point of data) {
    if (point.value > max.value) {
      max = point;
    }
    if (point.value < min.value) {
      min = point;
    }
  }
  return `共 ${data.length} 个数据点，合计 ${total.toFixed(1)} ${unit}；最高为 ${max.label}，${max.value.toFixed(2)} ${unit}；最低为 ${min.label}，${min.value.toFixed(2)} ${unit}`;
}

function AnimatedBar({ height, color }: { height: number; color: string }) {
  const reducedMotion = useReducedMotion();
  const animatedHeight = useRef(new Animated.Value(height)).current;

  useEffect(() => {
    if (reducedMotion) {
      animatedHeight.setValue(height);
      return;
    }
    Animated.timing(animatedHeight, {
      toValue: height,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [animatedHeight, height, reducedMotion]);

  return <Animated.View style={[styles.chartBar, { height: animatedHeight, backgroundColor: color }]} />;
}

export function BarChart({
  data,
  accent = COLORS.green,
  unit = 'kWh',
  accessibilityLabel,
  baseline,
}: {
  data: TrendPoint[];
  accent?: string;
  unit?: string;
  accessibilityLabel: string;
  baseline?: number;
}) {
  const [selectedIndex, setSelectedIndex] = useState(data.length - 1);
  const safeIndex = Math.min(selectedIndex, data.length - 1);
  const selected = data[safeIndex];
  const maxValue = Math.max(...data.map((item) => item.value), baseline ?? 0.1);

  return (
    <View>
      <View style={styles.chartReadout}>
        <Text style={styles.chartReadoutLabel}>{selected.label} 时段</Text>
        <Text style={styles.chartReadoutValue}>
          {selected.value.toFixed(selected.value < 2 ? 2 : 1)} {unit}
        </Text>
      </View>
      <View style={styles.chartPlot}>
        <View style={[styles.gridLine, { bottom: '25%' }]} />
        <View style={[styles.gridLine, { bottom: '50%' }]} />
        <View style={[styles.gridLine, { bottom: '75%' }]} />
        {baseline ? (
          <View
            style={[
              styles.baselineLine,
              { bottom: `${Math.min(92, (baseline / maxValue) * 100)}%` },
            ]}
          >
            <Text style={styles.baselineLabel}>基线</Text>
          </View>
        ) : null}
        <View
          accessible
          accessibilityLabel={`${accessibilityLabel}。${describeTrend(data, unit)}`}
          style={styles.chartColumns}
        >
          {data.map((item, index) => {
            const isSelected = safeIndex === index;
            const barHeight = Math.max(8, (item.value / maxValue) * 104);
            return (
              <PressableScale
                key={`${item.label}-${index}`}
                accessibilityRole="button"
                accessibilityLabel={`${item.label}，${item.value.toFixed(2)} ${unit}`}
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelectedIndex(index)}
                pressedOpacity={0.7}
                scaleTo={1}
                style={styles.chartColumn}
              >
                <AnimatedBar color={isSelected ? accent : '#DCE8E2'} height={barHeight} />
              </PressableScale>
            );
          })}
        </View>
      </View>
      <View style={styles.chartLabels}>
        {data.map((item, index) => (
          <Text
            key={`${item.label}-label-${index}`}
            style={[
              styles.chartLabel,
              safeIndex === index && { color: accent, fontWeight: '700' },
            ]}
            numberOfLines={1}
          >
            {item.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chartReadout: {
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  chartReadoutLabel: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
  },
  chartReadoutValue: {
    color: COLORS.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  chartPlot: {
    height: 120,
    position: 'relative',
  },
  chartColumns: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 5,
  },
  chartColumn: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 1,
    zIndex: 2,
  },
  chartBar: {
    width: '72%',
    maxWidth: 28,
    minWidth: 8,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    alignSelf: 'center',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#EDF1EF',
  },
  baselineLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#B8C8C0',
    zIndex: 1,
  },
  baselineLabel: {
    position: 'absolute',
    right: 0,
    top: -14,
    color: COLORS.subtle,
    fontSize: 8,
    lineHeight: 11,
  },
  chartLabels: {
    marginTop: 7,
    flexDirection: 'row',
    gap: 5,
  },
  chartLabel: {
    flex: 1,
    color: COLORS.subtle,
    fontSize: 8,
    lineHeight: 12,
    textAlign: 'center',
  },
});
