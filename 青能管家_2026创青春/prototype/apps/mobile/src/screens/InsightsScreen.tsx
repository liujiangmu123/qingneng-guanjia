import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AnimatedNumber } from '../components/AnimatedNumber';
import { BarChart } from '../components/BarChart';
import { Card } from '../components/Card';
import { PageIntro } from '../components/PageIntro';
import { PressableScale } from '../components/PressableScale';
import { ProgressBar } from '../components/ProgressBar';
import { SectionTitle } from '../components/SectionTitle';
import { SegmentedControl } from '../components/SegmentedControl';
import { Tag } from '../components/Tag';
import { COLORS, sharedStyles } from '../theme';
import type { DialogState, PeriodKey, Scenario } from '../types';

export function InsightsScreen({
  scenario,
  personalized,
  onOpenDialog,
}: {
  scenario: Scenario;
  personalized: boolean;
  onOpenDialog: (dialog: NonNullable<DialogState>) => void;
}) {
  const [period, setPeriod] = useState<PeriodKey>('week');
  const trend = period === 'week' ? scenario.weekTrend : scenario.monthTrend;
  const periodLabel = period === 'week' ? '本周' : '近四周';
  const total = trend.reduce((sum, item) => sum + item.value, 0);

  const suggestionTitle = personalized
    ? scenario.suggestion
    : '离开宿舍随手关灯，睡前断开待机插排。';
  const suggestionCaption = personalized
    ? '点按查看推荐逻辑与估算边界'
    : '已关闭个性化建议 · 当前展示通用节能提示';
  const suggestionDialog: NonNullable<DialogState> = personalized
    ? {
        title: '为什么推荐这一步？',
        body: scenario.suggestion,
        bullets: [
          '优先选择成本低、容易完成的动作',
          '节电量是基于场景参数的模拟估算',
          '实际效果会受天气、设备与使用习惯影响',
        ],
      }
    : {
        title: '通用节能提示',
        body: '你已在“我的 · 隐私设置”里关闭个性化建议，这里只显示与当前场景无关的通用行动。',
        bullets: [
          '离开宿舍随手关灯',
          '睡前断开待机插排',
          '按学校与季节建议设置空调温度',
        ],
      };

  return (
    <View>
      <PageIntro
        eyebrow="趋势洞察"
        title="不只看数字，更看原因"
        description="每条结论都给出判断依据，也告诉你下一步能做什么。"
      />

      <SegmentedControl
        accessibilityLabel="切换趋势周期"
        options={[
          { key: 'week' as const, label: '本周', accessibilityLabel: '查看本周趋势' },
          { key: 'month' as const, label: '近四周', accessibilityLabel: '查看近四周趋势' },
        ]}
        value={period}
        onChange={setPeriod}
      />

      <Card style={styles.insightHero}>
        <View style={styles.insightHeroTop}>
          <View>
            <Text style={styles.metricLabel}>{periodLabel}模拟用电</Text>
            <View style={styles.insightTotalRow}>
              <AnimatedNumber
                accessibilityLabel={`${periodLabel}模拟用电合计 ${total.toFixed(1)} 千瓦时`}
                format={(value) => value.toFixed(1)}
                style={styles.insightTotal}
                value={total}
              />
              <Text style={styles.insightTotalUnit}> kWh</Text>
            </View>
          </View>
          <Tag
            label={`${scenario.delta < 0 ? '下降' : '上升'} ${Math.abs(scenario.delta)}%`}
            tone={scenario.delta < 0 ? 'positive' : 'warning'}
          />
        </View>
        <BarChart
          key={`${scenario.key}-${period}`}
          data={trend}
          accent={scenario.tone === 'warning' ? COLORS.amber : COLORS.green}
          accessibilityLabel={`${periodLabel}模拟用电趋势，可点选日期`}
        />
      </Card>

      <SectionTitle eyebrow="一句话结论" title="这组趋势说明什么？" />
      <Card style={styles.conclusionCard}>
        <View style={styles.quoteMark}>
          <Text style={styles.quoteMarkText}>“</Text>
        </View>
        <Text style={styles.conclusionText}>{scenario.conclusion}</Text>
        <View style={styles.conclusionDivider} />
        <Text style={styles.conclusionReason}>{scenario.reason}</Text>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="查看结论生成方式"
          onPress={() =>
            onOpenDialog({
              title: '结论如何生成？',
              body: '演示版只使用当前仿真场景里的趋势、基线和分时占比，通过预设规则生成易懂文字。',
              bullets: [
                '连续变化比单个高点更重要',
                '先看偏差，再看贡献最大的时段',
                '结论不等同于设备诊断或安全认定',
              ],
            })
          }
          pressedOpacity={0.55}
          scaleTo={0.98}
          style={styles.explainLink}
        >
          <Text style={styles.explainLinkText}>查看判断依据  ›</Text>
        </PressableScale>
      </Card>

      <SectionTitle eyebrow="分时构成" title="电量集中在哪些时段？" />
      <Card>
        {scenario.categories.map((category, index) => (
          <View
            key={category.name}
            style={[
              styles.categoryRow,
              index < scenario.categories.length - 1 && sharedStyles.rowDivider,
            ]}
          >
            <View style={[styles.categoryDot, { backgroundColor: category.color }]} />
            <View style={styles.categoryContent}>
              <View style={styles.categoryTitleRow}>
                <Text style={styles.categoryName}>{category.name}</Text>
                <Text style={styles.categoryValue}>
                  {category.value.toFixed(1)} kWh · {category.share}%
                </Text>
              </View>
              <ProgressBar
                value={category.share / 100}
                color={category.color}
                label={`${category.name}占比 ${category.share}%`}
              />
              <Text style={styles.categoryHint}>{category.hint}</Text>
            </View>
          </View>
        ))}
        <Text style={sharedStyles.dataCaveat}>
          分时构成由宿舍总表时序数据汇总，不识别具体电器或人员状态。
        </Text>
      </Card>

      <SectionTitle eyebrow="行动建议" title="今天先做这一件事" />
      <Card
        accessibilityLabel={`查看行动建议：${suggestionTitle}`}
        onPress={() => onOpenDialog(suggestionDialog)}
        style={styles.actionSuggestion}
      >
        <View style={styles.actionNumber}>
          <Text style={styles.actionNumberText}>01</Text>
        </View>
        <View style={sharedStyles.flexOne}>
          <Text style={sharedStyles.cardTitle}>{suggestionTitle}</Text>
          <Text style={sharedStyles.cardDescription}>{suggestionCaption}</Text>
        </View>
        <Text style={sharedStyles.chevron}>›</Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  insightHero: {
    paddingBottom: 16,
  },
  insightHeroTop: {
    marginBottom: 17,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  metricLabel: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
  },
  insightTotalRow: {
    marginTop: 3,
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  insightTotal: {
    color: COLORS.ink,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  insightTotalUnit: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  conclusionCard: {
    paddingTop: 22,
  },
  quoteMark: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: COLORS.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteMarkText: {
    color: COLORS.green,
    fontSize: 25,
    lineHeight: 30,
    fontWeight: '900',
  },
  conclusionText: {
    marginTop: 14,
    color: COLORS.ink,
    fontSize: 18,
    lineHeight: 28,
    fontWeight: '800',
  },
  conclusionDivider: {
    height: 1,
    marginVertical: 16,
    backgroundColor: COLORS.line,
  },
  conclusionReason: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
  },
  explainLink: {
    minHeight: 44,
    marginTop: 10,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  explainLinkText: {
    color: COLORS.green,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '800',
  },
  categoryRow: {
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  categoryDot: {
    width: 9,
    height: 9,
    marginTop: 5,
    borderRadius: 5,
  },
  categoryContent: {
    flex: 1,
  },
  categoryTitleRow: {
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  categoryName: {
    color: COLORS.ink,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
  },
  categoryValue: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    fontVariant: ['tabular-nums'],
  },
  categoryHint: {
    marginTop: 6,
    color: COLORS.subtle,
    fontSize: 10,
    lineHeight: 15,
  },
  actionSuggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  actionNumber: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionNumberText: {
    color: COLORS.greenDark,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '900',
  },
});
