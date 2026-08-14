import { Platform, StyleSheet } from 'react-native';

import type { Tone } from '../types';

export const COLORS = {
  canvas: '#F3F6F2',
  surface: '#FFFFFF',
  ink: '#17332B',
  muted: '#6B7D76',
  subtle: '#91A099',
  line: '#E3EAE6',
  green: '#167856',
  greenDark: '#0F5A41',
  greenSoft: '#E4F3EC',
  lime: '#C8E96B',
  limeSoft: '#F0F7D9',
  amber: '#D97735',
  amberSoft: '#FFF0E4',
  blue: '#3F729E',
  blueSoft: '#E8F1F8',
  dark: '#123A2E',
  darkSoft: '#1B4A3C',
  white: '#FFFFFF',
  danger: '#BA4F47',
} as const;

export function toneColors(tone: Tone) {
  if (tone === 'warning') {
    return { foreground: COLORS.amber, background: COLORS.amberSoft };
  }
  if (tone === 'calm') {
    return { foreground: COLORS.blue, background: COLORS.blueSoft };
  }
  if (tone === 'neutral') {
    return { foreground: COLORS.muted, background: '#EEF2F0' };
  }
  return { foreground: COLORS.green, background: COLORS.greenSoft };
}

export const cardShadow = Platform.select({
  ios: {
    shadowColor: '#17332B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
  },
  android: {
    elevation: 2,
  },
  default: {},
});

/** 跨屏幕复用的少量基础样式，避免各文件重复定义。 */
export const sharedStyles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  eyebrow: {
    color: COLORS.green,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  cardTitle: {
    color: COLORS.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
  cardDescription: {
    marginTop: 4,
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  chevron: {
    color: COLORS.subtle,
    fontSize: 23,
    lineHeight: 24,
    fontWeight: '400',
  },
  dataCaveat: {
    marginTop: 13,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
  },
});
