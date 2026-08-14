import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressableScale } from '../components/PressableScale';
import { Tag } from '../components/Tag';
import {
  APP_NAME,
  APP_ONE_LINER,
  APP_STAGE,
  APP_TAGLINE,
  APP_VERSION,
  CAPABILITY_BOUNDARIES,
  PRIVACY_PRINCIPLES,
  SIMULATION_NOTICE,
} from '../data/about';
import { CARBON_FACTOR_KG_PER_KWH, CARBON_FACTOR_SCOPE, SCENARIOS } from '../data/scenarios';
import { COLORS, sharedStyles } from '../theme';

function AboutSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function AboutModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal animationType="slide" onRequestClose={onClose} visible={visible}>
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.root}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.headerTitle}>
            关于青能管家
          </Text>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="关闭关于页面"
            hitSlop={8}
            onPress={onClose}
            style={styles.closeButton}
          >
            <Text style={styles.closeButtonText}>×</Text>
          </PressableScale>
        </View>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.brandBlock}>
            <View style={styles.brandMark}>
              <Text style={styles.brandMarkText}>青</Text>
              <View style={styles.brandSeed} />
            </View>
            <Text style={styles.appName}>{APP_NAME}</Text>
            <Text style={styles.appTagline}>{APP_TAGLINE}</Text>
            <View style={styles.versionRow}>
              <Tag label={`版本 ${APP_VERSION}`} tone="calm" />
              <Tag label={APP_STAGE} tone="neutral" />
            </View>
          </View>

          <AboutSection title="这是什么">
            <Text style={styles.bodyText}>{APP_ONE_LINER}</Text>
          </AboutSection>

          <AboutSection title="能力边界">
            {CAPABILITY_BOUNDARIES.map((item) => (
              <View key={item} style={styles.bulletRow}>
                <View style={styles.bulletDot} />
                <Text style={styles.bulletText}>{item}</Text>
              </View>
            ))}
          </AboutSection>

          <AboutSection title="隐私六原则摘要">
            {PRIVACY_PRINCIPLES.map((principle, index) => (
              <View
                key={principle.name}
                style={[
                  styles.principleRow,
                  index < PRIVACY_PRINCIPLES.length - 1 && sharedStyles.rowDivider,
                ]}
              >
                <View style={styles.principleBadge}>
                  <Text style={styles.principleBadgeText}>{index + 1}</Text>
                </View>
                <View style={sharedStyles.flexOne}>
                  <Text style={styles.principleName}>{principle.name}</Text>
                  <Text style={styles.principleSummary}>{principle.summary}</Text>
                </View>
              </View>
            ))}
          </AboutSection>

          <AboutSection title="数据与估算口径">
            <View style={styles.bulletRow}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>{SIMULATION_NOTICE}，共 {SCENARIOS.length} 个内置演示场景。</Text>
            </View>
            <View style={styles.bulletRow}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>
                碳排估算系数 {CARBON_FACTOR_KG_PER_KWH} kgCO₂/kWh（{CARBON_FACTOR_SCOPE}），仅用于教育性展示。
              </Text>
            </View>
            <View style={styles.bulletRow}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>
                所有交互状态仅保存在本机，可随时在“我的”页重置。
              </Text>
            </View>
          </AboutSection>

          <Text style={styles.footer}>
            2026 年“创青春”参赛项目演示原型{'\n'}青能管家项目组
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: COLORS.ink,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '900',
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EFF3F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: COLORS.ink,
    fontSize: 25,
    lineHeight: 27,
    fontWeight: '400',
  },
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  brandBlock: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  brandMark: {
    width: 66,
    height: 66,
    borderRadius: 21,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  brandMarkText: {
    color: COLORS.white,
    fontSize: 29,
    lineHeight: 37,
    fontWeight: '900',
  },
  brandSeed: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 12,
    right: 6,
    top: 6,
    backgroundColor: COLORS.lime,
    borderWidth: 2,
    borderColor: COLORS.green,
  },
  appName: {
    marginTop: 12,
    color: COLORS.ink,
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '900',
  },
  appTagline: {
    marginTop: 3,
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.7,
  },
  versionRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  section: {
    marginTop: 14,
    padding: 18,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#E7ECE9',
  },
  sectionTitle: {
    marginBottom: 10,
    color: COLORS.ink,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '900',
  },
  bodyText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginBottom: 8,
  },
  bulletDot: {
    width: 6,
    height: 6,
    marginTop: 7,
    borderRadius: 3,
    backgroundColor: COLORS.green,
  },
  bulletText: {
    flex: 1,
    color: COLORS.ink,
    fontSize: 12,
    lineHeight: 19,
  },
  principleRow: {
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  principleBadge: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: COLORS.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  principleBadgeText: {
    color: COLORS.green,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
  },
  principleName: {
    color: COLORS.ink,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
  },
  principleSummary: {
    marginTop: 2,
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
  },
  footer: {
    marginTop: 26,
    color: COLORS.subtle,
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
  },
});
