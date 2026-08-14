import { StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '../components/ActionButton';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { BarChart } from '../components/BarChart';
import { Card } from '../components/Card';
import { PageIntro } from '../components/PageIntro';
import { PressableScale } from '../components/PressableScale';
import { ProgressBar } from '../components/ProgressBar';
import { SectionTitle } from '../components/SectionTitle';
import { Tag } from '../components/Tag';
import { CARBON_FACTOR_KG_PER_KWH } from '../data/scenarios';
import { CHALLENGE_TOTAL_DAYS } from '../data/tasks';
import { COLORS, sharedStyles, toneColors } from '../theme';
import type { DialogState, Scenario, TabKey } from '../types';

export function HomeScreen({
  scenario,
  totalPoints,
  challengeDaysCount,
  onNavigate,
  onOpenDialog,
}: {
  scenario: Scenario;
  totalPoints: number;
  challengeDaysCount: number;
  onNavigate: (tab: TabKey) => void;
  onOpenDialog: (dialog: NonNullable<DialogState>) => void;
}) {
  const isSaving = scenario.delta < 0;
  const deltaColor = isSaving ? COLORS.lime : '#FFD0AF';
  const remainingDays = Math.max(0, CHALLENGE_TOTAL_DAYS - challengeDaysCount);

  return (
    <View>
      <PageIntro
        eyebrow="学生端 · 2号宿舍楼"
        title="今天也在稳稳省电"
        description="把复杂的用电曲线，变成一眼能懂的行动建议。"
      />

      <View
        accessible
        accessibilityLabel={`今日模拟用电 ${scenario.today.toFixed(1)} 千瓦时，${scenario.status}，低碳等级 ${scenario.grade}`}
        style={styles.heroCard}
      >
        <View style={styles.heroOrbLarge} />
        <View style={styles.heroOrbSmall} />
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.heroEyebrow}>今日用电 · 截至 22:00</Text>
            <Text style={styles.heroMeta}>个人宿舍模拟口径</Text>
          </View>
          <Tag label={scenario.status} tone={scenario.tone} />
        </View>

        <View style={styles.heroMain}>
          <View style={styles.heroValueBlock}>
            <View style={styles.valueLine}>
              <AnimatedNumber
                accessibilityLabel={`今日用电 ${scenario.today.toFixed(1)} 千瓦时`}
                format={(value) => value.toFixed(1)}
                style={styles.heroValue}
                value={scenario.today}
              />
              <Text style={styles.heroUnit}>kWh</Text>
            </View>
            <Text style={[styles.deltaText, { color: deltaColor }]}>
              {isSaving ? '↓' : '↑'} {Math.abs(scenario.delta)}% 较个人基线
            </Text>
          </View>
          <View style={styles.gradeRing}>
            <Text style={styles.gradeValue}>{scenario.grade}</Text>
            <Text style={styles.gradeCaption}>{scenario.gradeCaption}</Text>
          </View>
        </View>

        <View style={styles.heroDivider} />
        <View style={styles.heroMetrics}>
          <View style={styles.heroMetric}>
            <Text style={styles.heroMetricLabel}>估算碳排</Text>
            <View style={styles.heroMetricValueRow}>
              <AnimatedNumber
                accessibilityLabel={`估算碳排 ${scenario.carbon.toFixed(2)} 千克`}
                format={(value) => value.toFixed(2)}
                style={styles.heroMetricValue}
                value={scenario.carbon}
              />
              <Text style={styles.heroMetricValue}> kg</Text>
            </View>
            <Text style={styles.heroMetricCaption}>{CARBON_FACTOR_KG_PER_KWH} kgCO₂/kWh</Text>
          </View>
          <View style={styles.heroMetricDivider} />
          <View style={styles.heroMetric}>
            <Text style={styles.heroMetricLabel}>低碳积分</Text>
            <View style={styles.heroMetricValueRow}>
              <AnimatedNumber
                accessibilityLabel={`低碳积分 ${totalPoints} 分`}
                format={(value) => Math.round(value).toLocaleString('zh-CN')}
                style={styles.heroMetricValue}
                value={totalPoints}
              />
              <Text style={styles.heroMetricValue}> 分</Text>
            </View>
          </View>
        </View>
      </View>

      <Card style={styles.baselineCard}>
        <View style={styles.baselineIcon}>
          <Text style={styles.baselineIconText}>≈</Text>
        </View>
        <View style={sharedStyles.flexOne}>
          <Text style={sharedStyles.cardTitle}>个人基线 {scenario.baseline.toFixed(1)} kWh</Text>
          <Text style={sharedStyles.cardDescription}>
            由内置的 14 日同类时段样本生成，仅用于演示比较逻辑。
          </Text>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="查看基线解释"
          hitSlop={8}
          onPress={() =>
            onOpenDialog({
              title: '“个人基线”是什么？',
              body: '原型把同类学习日、相同时段的仿真用电做平滑平均，用它判断今天是偏高还是偏低。',
              bullets: [
                '不是学校或电网提供的真实数据',
                '不会用于计费或安全告警',
                '切换仿真场景后，比较结果会同步变化',
              ],
            })
          }
          style={styles.infoButton}
        >
          <Text style={styles.infoButtonText}>i</Text>
        </PressableScale>
      </Card>

      <SectionTitle
        eyebrow="分时趋势"
        title="今天什么时候最耗电？"
        actionLabel="看洞察"
        onAction={() => onNavigate('insights')}
      />
      <Card style={styles.chartCard}>
        <BarChart
          key={scenario.key}
          data={scenario.trend}
          accent={scenario.tone === 'warning' ? COLORS.amber : COLORS.green}
          accessibilityLabel="今日每三小时模拟用电柱状图，可点选时段"
          baseline={scenario.baseline / scenario.trend.length}
        />
        <View style={styles.chartFootnote}>
          <View style={styles.liveDot} />
          <Text style={styles.chartFootnoteText}>
            点按柱形可查看时段值 · 单位 kWh · 下拉页面可模拟刷新
          </Text>
        </View>
      </Card>

      <SectionTitle eyebrow="智能判断" title="状态与下一步" />
      <Card
        accessibilityLabel={`查看状态解释：${scenario.alertTitle}`}
        onPress={() =>
          onOpenDialog({
            title: scenario.alertTitle,
            body: scenario.reason,
            bullets: [
              '判断来自当前选中的原型仿真场景',
              '只能解释曲线特征，不能识别真实电器',
              `建议：${scenario.suggestion}`,
            ],
          })
        }
        style={styles.statusCard}
      >
        <View style={[styles.statusIcon, { backgroundColor: toneColors(scenario.tone).background }]}>
          <Text style={[styles.statusIconText, { color: toneColors(scenario.tone).foreground }]}>
            {scenario.tone === 'warning' ? '!' : '✓'}
          </Text>
        </View>
        <View style={sharedStyles.flexOne}>
          <View style={styles.statusTitleRow}>
            <Text style={sharedStyles.cardTitle}>{scenario.alertTitle}</Text>
            <Text style={sharedStyles.chevron}>›</Text>
          </View>
          <Text style={sharedStyles.cardDescription}>{scenario.alertBody}</Text>
        </View>
      </Card>

      <View style={styles.splitCards}>
        <Card style={[styles.miniMetricCard, sharedStyles.flexOne]}>
          <View style={styles.miniMetricTop}>
            <Text style={styles.miniMetricGlyph}>叶</Text>
            <Tag label={scenario.grade} tone={scenario.tone} />
          </View>
          <Text style={styles.miniMetricLabel}>本周低碳等级</Text>
          <Text style={styles.miniMetricValue}>{scenario.gradeCaption}</Text>
        </Card>
        <Card
          accessibilityLabel="前往积分与低碳任务"
          onPress={() => onNavigate('tasks')}
          style={[styles.miniMetricCard, sharedStyles.flexOne]}
        >
          <View style={styles.miniMetricTop}>
            <Text style={styles.miniMetricGlyph}>星</Text>
            <Text style={sharedStyles.chevron}>›</Text>
          </View>
          <Text style={styles.miniMetricLabel}>可用积分</Text>
          <AnimatedNumber
            accessibilityLabel={`可用积分 ${totalPoints} 分`}
            format={(value) => Math.round(value).toLocaleString('zh-CN')}
            style={styles.miniMetricValue}
            value={totalPoints}
          />
        </Card>
      </View>

      <Card style={styles.challengeCard}>
        <View style={styles.challengeHeader}>
          <View>
            <Text style={styles.challengeOverline}>校园低碳挑战周</Text>
            <Text style={styles.challengeTitle}>
              {remainingDays > 0 ? `再坚持 ${remainingDays} 天，点亮新徽章` : '7 天全部完成，徽章已点亮'}
            </Text>
          </View>
          <View style={styles.challengeCount}>
            <Text style={styles.challengeCountStrong}>{challengeDaysCount}</Text>
            <Text style={styles.challengeCountText}> / {CHALLENGE_TOTAL_DAYS} 天</Text>
          </View>
        </View>
        <ProgressBar
          value={challengeDaysCount / CHALLENGE_TOTAL_DAYS}
          color={COLORS.lime}
          label={`低碳挑战周已完成 ${challengeDaysCount} 天，共 ${CHALLENGE_TOTAL_DAYS} 天`}
        />
        <View style={styles.challengeFooter}>
          <Text style={styles.challengeHint}>完成今日任务可获得 8—20 积分</Text>
          <ActionButton label="去完成" variant="soft" onPress={() => onNavigate('tasks')} />
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    minHeight: 280,
    padding: 21,
    borderRadius: 26,
    backgroundColor: COLORS.dark,
    overflow: 'hidden',
  },
  heroOrbLarge: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    right: -80,
    top: -86,
    backgroundColor: 'rgba(200, 233, 107, 0.10)',
  },
  heroOrbSmall: {
    position: 'absolute',
    width: 105,
    height: 105,
    borderRadius: 53,
    right: 62,
    bottom: -62,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  heroEyebrow: {
    color: '#DDEBE4',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  heroMeta: {
    marginTop: 3,
    color: '#91ADA3',
    fontSize: 10,
    lineHeight: 15,
  },
  heroMain: {
    marginTop: 21,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroValueBlock: {
    flex: 1,
  },
  valueLine: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 7,
  },
  heroValue: {
    color: COLORS.white,
    fontSize: 52,
    lineHeight: 58,
    fontWeight: '900',
    letterSpacing: -2.2,
    fontVariant: ['tabular-nums'],
  },
  heroUnit: {
    marginBottom: 8,
    color: '#B5CBC1',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  deltaText: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '800',
  },
  gradeRing: {
    width: 91,
    height: 91,
    borderRadius: 46,
    borderWidth: 7,
    borderColor: 'rgba(200, 233, 107, 0.72)',
    backgroundColor: COLORS.darkSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeValue: {
    color: COLORS.lime,
    fontSize: 28,
    lineHeight: 31,
    fontWeight: '900',
  },
  gradeCaption: {
    marginTop: 1,
    color: '#DCE8E2',
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '700',
  },
  heroDivider: {
    height: 1,
    marginTop: 21,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroMetrics: {
    paddingTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroMetric: {
    flex: 1,
  },
  heroMetricDivider: {
    width: 1,
    height: 31,
    marginHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroMetricLabel: {
    color: '#8FA99F',
    fontSize: 10,
    lineHeight: 14,
  },
  heroMetricValueRow: {
    marginTop: 3,
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  heroMetricValue: {
    color: COLORS.white,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  heroMetricCaption: {
    marginTop: 1,
    color: '#8FA99F',
    fontSize: 8,
    lineHeight: 11,
  },
  baselineCard: {
    marginTop: 12,
    padding: 14,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  baselineIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  baselineIconText: {
    color: COLORS.green,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
  },
  infoButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoButtonText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  chartCard: {
    paddingBottom: 14,
  },
  chartFootnote: {
    marginTop: 13,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.green,
  },
  chartFootnoteText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
  },
  statusIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIconText: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  statusTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  splitCards: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 12,
  },
  miniMetricCard: {
    minHeight: 135,
    padding: 15,
  },
  miniMetricTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniMetricGlyph: {
    color: COLORS.green,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  miniMetricLabel: {
    marginTop: 18,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
  },
  miniMetricValue: {
    marginTop: 3,
    color: COLORS.ink,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '900',
  },
  challengeCard: {
    marginTop: 28,
    backgroundColor: COLORS.dark,
    borderColor: COLORS.dark,
  },
  challengeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  challengeOverline: {
    color: COLORS.lime,
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  challengeTitle: {
    marginTop: 5,
    color: COLORS.white,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
  },
  challengeCount: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  challengeCountStrong: {
    color: COLORS.lime,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '900',
  },
  challengeCountText: {
    color: '#A9BEB5',
    fontSize: 10,
    lineHeight: 15,
  },
  challengeFooter: {
    marginTop: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  challengeHint: {
    flex: 1,
    color: '#A9BEB5',
    fontSize: 10,
    lineHeight: 16,
  },
});
