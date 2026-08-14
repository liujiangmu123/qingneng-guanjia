import { createContext, useContext } from 'react';

/**
 * 全局“减少动效”开关（来自隐私设置）。
 * 为 true 时跳过缩放 / 数字滚动等装饰性动画，仅保留必要的状态反馈。
 */
export const MotionContext = createContext(false);

export function useReducedMotion(): boolean {
  return useContext(MotionContext);
}
