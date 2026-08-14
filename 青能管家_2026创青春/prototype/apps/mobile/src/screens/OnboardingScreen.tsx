import { useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '../components/ActionButton';
import { PressableScale } from '../components/PressableScale';
import { ONBOARDING_SLIDES, SIMULATION_NOTICE } from '../data/about';
import { COLORS, sharedStyles } from '../theme';

/** 首次启动引导：这是什么 → 数据从哪来 → 如何参与。 */
export function OnboardingScreen({ onFinish }: { onFinish: () => void }) {
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const lastIndex = ONBOARDING_SLIDES.length - 1;
  const isLast = pageIndex === lastIndex;

  const handleMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / Math.max(1, width));
    setPageIndex(Math.max(0, Math.min(lastIndex, nextIndex)));
  };

  const goTo = (index: number) => {
    const target = Math.max(0, Math.min(lastIndex, index));
    scrollRef.current?.scrollTo({ x: target * width, animated: true });
    setPageIndex(target);
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.root}>
      <StatusBar animated style="dark" />

      <View style={styles.topBar}>
        <View style={styles.brandMini}>
          <Text style={styles.brandMiniText}>青</Text>
        </View>
        {!isLast ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="跳过引导，直接开始体验"
            hitSlop={8}
            onPress={onFinish}
            pressedOpacity={0.55}
            scaleTo={0.96}
            style={styles.skipButton}
          >
            <Text style={styles.skipText}>跳过</Text>
          </PressableScale>
        ) : null}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        onMomentumScrollEnd={handleMomentumEnd}
        showsHorizontalScrollIndicator={false}
        style={sharedStyles.flexOne}
      >
        {ONBOARDING_SLIDES.map((slide, index) => (
          <View key={slide.key} style={[styles.slide, { width }]}>
            <View style={styles.slideInner}>
              <View style={[styles.slideGlyphWrap, { backgroundColor: slide.glyphBackground }]}>
                <Text style={[styles.slideGlyph, { color: slide.glyphColor }]}>{slide.glyph}</Text>
              </View>
              <Text style={styles.slideStep}>
                {index + 1} / {ONBOARDING_SLIDES.length}
              </Text>
              <Text style={sharedStyles.eyebrow}>{slide.eyebrow}</Text>
              <Text accessibilityRole="header" style={styles.slideTitle}>
                {slide.title}
              </Text>
              <Text style={styles.slideBody}>{slide.body}</Text>
              <View style={styles.pointList}>
                {slide.points.map((point) => (
                  <View key={point} style={styles.pointRow}>
                    <View style={styles.pointDot} />
                    <Text style={styles.pointText}>{point}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottomBar}>
        <View
          accessible
          accessibilityLabel={`第 ${pageIndex + 1} 屏，共 ${ONBOARDING_SLIDES.length} 屏`}
          style={styles.dots}
        >
          {ONBOARDING_SLIDES.map((slide, index) => (
            <View
              key={slide.key}
              style={[styles.dot, index === pageIndex && styles.dotActive]}
            />
          ))}
        </View>
        <ActionButton
          label={isLast ? '开始体验' : '下一步'}
          accessibilityHint={isLast ? '进入应用主界面' : '查看下一屏介绍'}
          onPress={() => {
            if (isLast) {
              onFinish();
            } else {
              goTo(pageIndex + 1);
            }
          }}
        />
        <Text style={styles.notice}>{SIMULATION_NOTICE}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  topBar: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  brandMini: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMiniText: {
    color: COLORS.white,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  skipButton: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: '#E9EFEB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
  },
  slide: {
    flex: 1,
  },
  slideInner: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingTop: 28,
    justifyContent: 'center',
  },
  slideGlyphWrap: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideGlyph: {
    fontSize: 32,
    lineHeight: 42,
    fontWeight: '900',
  },
  slideStep: {
    marginTop: 22,
    marginBottom: 6,
    color: COLORS.subtle,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  slideTitle: {
    marginTop: 6,
    color: COLORS.ink,
    fontSize: 30,
    lineHeight: 40,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  slideBody: {
    marginTop: 12,
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 23,
  },
  pointList: {
    marginTop: 22,
    gap: 10,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 15,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#E7ECE9',
  },
  pointDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.green,
  },
  pointText: {
    flex: 1,
    color: COLORS.ink,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  bottomBar: {
    paddingHorizontal: 28,
    paddingTop: 10,
    paddingBottom: 14,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  dots: {
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 7,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#CBD8D1',
  },
  dotActive: {
    width: 22,
    backgroundColor: COLORS.green,
  },
  notice: {
    marginTop: 12,
    color: COLORS.subtle,
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
  },
});
