import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, type StyleProp, type TextStyle } from 'react-native';

import { useReducedMotion } from '../theme/motion';

/**
 * 数字滚动动效：value 变化时从旧值平滑过渡到新值。
 * “减少界面动效”开启时直接显示最终值。
 */
export function AnimatedNumber({
  value,
  format,
  style,
  duration = 650,
  accessibilityLabel,
}: {
  value: number;
  /** 数值格式化函数，默认保留 1 位小数。 */
  format?: (value: number) => string;
  style?: StyleProp<TextStyle>;
  duration?: number;
  accessibilityLabel?: string;
}) {
  const reducedMotion = useReducedMotion();
  const animated = useRef(new Animated.Value(value)).current;
  const previous = useRef(value);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (previous.current === value) {
      return;
    }
    previous.current = value;
    if (reducedMotion) {
      animated.setValue(value);
      setDisplay(value);
      return;
    }
    const listener = animated.addListener(({ value: current }) => setDisplay(current));
    Animated.timing(animated, {
      toValue: value,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) {
        setDisplay(value);
      }
    });
    return () => animated.removeListener(listener);
  }, [animated, duration, reducedMotion, value]);

  const formatter = format ?? ((current: number) => current.toFixed(1));
  const text = formatter(display);

  return (
    <Text accessibilityLabel={accessibilityLabel ?? formatter(value)} style={style}>
      {text}
    </Text>
  );
}
