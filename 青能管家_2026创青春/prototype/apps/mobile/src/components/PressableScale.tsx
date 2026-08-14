import { useRef, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useReducedMotion } from '../theme/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  /** 按下时的缩放目标，默认 0.97。 */
  scaleTo?: number;
  /** 按下时的透明度目标，默认 0.85。 */
  pressedOpacity?: number;
  children?: ReactNode;
};

/**
 * 全应用统一的按压反馈：缩放 + 透明度的组合动画。
 * “减少界面动效”开启时只保留透明度变化，不做缩放。
 */
export function PressableScale({
  style,
  scaleTo = 0.97,
  pressedOpacity = 0.85,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: PressableScaleProps) {
  const reducedMotion = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const animate = (pressed: boolean) => {
    const targetScale = pressed ? scaleTo : 1;
    const targetOpacity = pressed ? pressedOpacity : 1;
    if (reducedMotion) {
      scale.setValue(1);
      opacity.setValue(targetOpacity);
      return;
    }
    Animated.parallel([
      Animated.spring(scale, {
        toValue: targetScale,
        speed: 40,
        bounciness: 0,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: targetOpacity,
        duration: 110,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(event: GestureResponderEvent) => {
        animate(true);
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        animate(false);
        onPressOut?.(event);
      }}
      style={[style, { transform: [{ scale }], opacity }]}
    >
      {children}
    </AnimatedPressable>
  );
}
