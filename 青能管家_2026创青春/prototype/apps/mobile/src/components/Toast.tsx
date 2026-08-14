import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../theme';
import { useReducedMotion } from '../theme/motion';

export type ToastData = {
  id: number;
  message: string;
} | null;

const SHOW_MS = 2400;

/** 底部轻提示：淡入淡出 + 自动消失，读屏软件会播报内容。 */
export function Toast({
  toast,
  bottomOffset,
  onDismiss,
}: {
  toast: ToastData;
  bottomOffset: number;
  onDismiss: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) {
      return;
    }
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    if (reducedMotion) {
      progress.setValue(1);
      hideTimer = setTimeout(() => {
        progress.setValue(0);
        onDismiss();
      }, SHOW_MS);
    } else {
      Animated.timing(progress, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      hideTimer = setTimeout(() => {
        Animated.timing(progress, { toValue: 0, duration: 180, useNativeDriver: true }).start(
          ({ finished }) => {
            if (finished) {
              onDismiss();
            }
          },
        );
      }, SHOW_MS);
    }
    return () => {
      if (hideTimer) {
        clearTimeout(hideTimer);
      }
    };
    // 以 id 为准：同文案连续触发也会重新计时。
  }, [toast?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!toast) {
    return null;
  }

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      pointerEvents="none"
      style={[
        styles.toast,
        {
          bottom: bottomOffset,
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }),
            },
          ],
        },
      ]}
    >
      <View style={styles.dot} />
      <Text numberOfLines={2} style={styles.text}>
        {toast.message}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 24,
    right: 24,
    maxWidth: 480,
    alignSelf: 'center',
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: COLORS.ink,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.lime,
  },
  text: {
    flex: 1,
    color: COLORS.white,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
});
