import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../components/Card';
import { PageIntro } from '../components/PageIntro';
import { PressableScale } from '../components/PressableScale';
import { SectionTitle } from '../components/SectionTitle';
import { Tag } from '../components/Tag';
import { ToggleRow } from '../components/ToggleRow';
import { APP_NAME, APP_STAGE, APP_VERSION, SIMULATION_NOTICE } from '../data/about';
import { COLORS, sharedStyles } from '../theme';
import type { DialogState, PrivacyKey } from '../types';
import { AboutModal } from './AboutModal';

function MenuCard({
  glyph,
  glyphColor,
  glyphBackground,
  title,
  description,
  accessibilityLabel,
  onPress,
}: {
  glyph: string;
  glyphColor: string;
  glyphBackground: string;
  title: string;
  description: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <Card accessibilityLabel={accessibilityLabel} onPress={onPress} style={styles.menuCard}>
      <View style={[styles.menuIcon, { backgroundColor: glyphBackground }]}>
        <Text style={[styles.menuIconText, { color: glyphColor }]}>{glyph}</Text>
      </View>
      <View style={sharedStyles.flexOne}>
        <Text style={sharedStyles.cardTitle}>{title}</Text>
        <Text style={sharedStyles.cardDescription}>{description}</Text>
      </View>
      <Text style={sharedStyles.chevron}>›</Text>
    </Card>
  );
}

export function ProfileScreen({
  privacySettings,
  onTogglePrivacy,
  onOpenScenario,
  onOpenDialog,
  onReset,
  onReplayOnboarding,
}: {
  privacySettings: Record<PrivacyKey, boolean>;
  onTogglePrivacy: (key: PrivacyKey, value: boolean) => void;
  onOpenScenario: () => void;
  onOpenDialog: (dialog: NonNullable<DialogState>) => void;
  onReset: () => void;
  onReplayOnboarding: () => void;
}) {
  const [aboutVisible, setAboutVisible] = useState(false);

  return (
    <View>
      <PageIntro
        eyebrow="我的"
        title="你好，林同学"
        description="演示身份 · 青城大学 2号宿舍楼"
      />

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>林</Text>
          <View style={styles.avatarLeaf}>
            <Text style={styles.avatarLeafText}>叶</Text>
          </View>
        </View>
        <View style={styles.profileCopy}>
          <View style={styles.profileNameRow}>
            <Text style={styles.profileName}>林同学</Text>
            <Tag label="演示账号" tone="calm" />
          </View>
          <Text style={styles.profileMeta}>环境工程 · 大二 · 宿舍 2-307</Text>
        </View>
      </View>

      <SectionTitle eyebrow="演示控制台" title="仿真数据与场景" />
      <MenuCard
        accessibilityLabel="切换原型仿真场景"
        glyph="景"
        glyphBackground={COLORS.greenSoft}
        glyphColor={COLORS.green}
        title="切换仿真场景"
        description="5 种剧本，可即时查看界面变化"
        onPress={onOpenScenario}
      />
      <MenuCard
        accessibilityLabel="查看演示模式说明"
        glyph="演"
        glyphBackground={COLORS.blueSoft}
        glyphColor={COLORS.blue}
        title="演示模式说明"
        description="数据来源、用途与能力边界"
        onPress={() =>
          onOpenDialog({
            title: '演示模式说明',
            body: '本 App 是参赛演示原型。页面中的电量、碳排、基线、分时构成、积分和结论全部由本地预设场景生成。',
            bullets: [
              '未连接学校宿舍电表或能源平台',
              '未读取真实学生身份、位置或设备',
              '不具备计费、设备控制和安全告警能力',
            ],
          })
        }
      />
      <MenuCard
        accessibilityLabel="重看首次启动引导"
        glyph="导"
        glyphBackground={COLORS.limeSoft}
        glyphColor={COLORS.greenDark}
        title="重看首次引导"
        description="回顾产品定位、数据来源与参与方式"
        onPress={onReplayOnboarding}
      />

      <SectionTitle eyebrow="隐私设置" title="把数据边界说在前面" />
      <Card>
        <ToggleRow
          title="个性化节能建议"
          description="按当前仿真场景生成建议；关闭后只显示通用提示"
          value={privacySettings.personalized}
          onValueChange={(value) => onTogglePrivacy('personalized', value)}
          accessibilityLabel="切换个性化节能建议"
        />
        <View style={sharedStyles.rowDivider} />
        <ToggleRow
          title="减少界面动效"
          description="关闭数字滚动与按压缩放动画，保留必要状态反馈"
          value={privacySettings.reducedMotion}
          onValueChange={(value) => onTogglePrivacy('reducedMotion', value)}
          accessibilityLabel="切换减少界面动效"
        />
      </Card>

      <Card
        accessibilityLabel="查看隐私清单"
        onPress={() =>
          onOpenDialog({
            title: '隐私清单',
            body: '当前原型没有网络请求。场景选择、任务、打卡与开关状态仅保存在本机存储中，可随时重置。',
            bullets: [
              '位置权限：未申请',
              '通知权限：未申请',
              '相册、相机与通讯录：未申请',
            ],
          })
        }
        style={styles.privacyCard}
      >
        <View style={styles.privacyHeader}>
          <Text style={styles.privacyTitle}>隐私清单</Text>
          <Tag label="0 项敏感权限" tone="positive" />
        </View>
        <View style={styles.privacyStats}>
          <View style={styles.privacyStat}>
            <Text style={styles.privacyStatValue}>0</Text>
            <Text style={styles.privacyStatLabel}>网络上传</Text>
          </View>
          <View style={styles.privacyStatDivider} />
          <View style={styles.privacyStat}>
            <Text style={styles.privacyStatValue}>0</Text>
            <Text style={styles.privacyStatLabel}>真实设备</Text>
          </View>
          <View style={styles.privacyStatDivider} />
          <View style={styles.privacyStat}>
            <Text style={styles.privacyStatValue}>本地</Text>
            <Text style={styles.privacyStatLabel}>场景生成</Text>
          </View>
        </View>
        <Text style={styles.privacyLink}>查看完整说明  ›</Text>
      </Card>

      <SectionTitle eyebrow="关于" title="版本与项目信息" />
      <MenuCard
        accessibilityLabel="打开关于青能管家页面"
        glyph="关"
        glyphBackground={COLORS.greenSoft}
        glyphColor={COLORS.green}
        title="关于青能管家"
        description={`版本 ${APP_VERSION} · 能力边界 · 隐私六原则`}
        onPress={() => setAboutVisible(true)}
      />

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="重置演示数据"
        accessibilityHint="清除本机保存的场景、任务、打卡、提醒与隐私设置"
        onPress={onReset}
        style={styles.resetButton}
      >
        <Text style={styles.resetButtonText}>重置演示数据</Text>
      </PressableScale>

      <View style={styles.appMeta}>
        <View style={styles.brandMini}>
          <Text style={styles.brandMiniText}>青</Text>
        </View>
        <Text style={styles.appMetaTitle}>
          {APP_NAME} · {APP_STAGE} {APP_VERSION}
        </Text>
        <Text style={styles.appMetaCaption}>Expo SDK 57 · {SIMULATION_NOTICE}</Text>
      </View>

      <AboutModal onClose={() => setAboutVisible(false)} visible={aboutVisible} />
    </View>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: COLORS.dark,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 21,
    backgroundColor: COLORS.lime,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarText: {
    color: COLORS.dark,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
  },
  avatarLeaf: {
    position: 'absolute',
    width: 21,
    height: 21,
    borderRadius: 8,
    right: -5,
    bottom: -4,
    backgroundColor: COLORS.green,
    borderWidth: 2,
    borderColor: COLORS.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLeafText: {
    color: COLORS.white,
    fontSize: 8,
    lineHeight: 11,
    fontWeight: '900',
  },
  profileCopy: {
    flex: 1,
  },
  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  profileName: {
    color: COLORS.white,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '900',
  },
  profileMeta: {
    marginTop: 6,
    color: '#A8BFB5',
    fontSize: 11,
    lineHeight: 16,
  },
  menuCard: {
    marginBottom: 10,
    padding: 15,
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
  },
  privacyCard: {
    marginTop: 12,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  privacyTitle: {
    color: COLORS.ink,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '900',
  },
  privacyStats: {
    marginTop: 18,
    paddingVertical: 14,
    borderRadius: 15,
    backgroundColor: '#F5F8F6',
    flexDirection: 'row',
    alignItems: 'center',
  },
  privacyStat: {
    flex: 1,
    alignItems: 'center',
  },
  privacyStatDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.line,
  },
  privacyStatValue: {
    color: COLORS.ink,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '900',
  },
  privacyStatLabel: {
    marginTop: 3,
    color: COLORS.muted,
    fontSize: 9,
    lineHeight: 13,
  },
  privacyLink: {
    marginTop: 13,
    color: COLORS.green,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    textAlign: 'right',
  },
  resetButton: {
    minHeight: 48,
    marginTop: 22,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E5C9C6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: {
    color: COLORS.danger,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
  },
  appMeta: {
    marginTop: 28,
    alignItems: 'center',
  },
  brandMini: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMiniText: {
    color: COLORS.white,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '900',
  },
  appMetaTitle: {
    marginTop: 9,
    color: COLORS.ink,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
  },
  appMetaCaption: {
    marginTop: 3,
    color: COLORS.subtle,
    fontSize: 9,
    lineHeight: 14,
  },
});
