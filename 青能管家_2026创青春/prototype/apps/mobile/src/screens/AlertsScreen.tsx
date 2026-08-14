import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { PageIntro } from '../components/PageIntro';
import { PressableScale } from '../components/PressableScale';
import { SectionTitle } from '../components/SectionTitle';
import { ToggleRow } from '../components/ToggleRow';
import { cardShadow, COLORS, sharedStyles, toneColors } from '../theme';
import type { DialogState, ReminderKey, Scenario, Tone } from '../types';

type AlertItem = {
  id: string;
  time: string;
  title: string;
  body: string;
  detail: string;
  tone: Tone;
  /** 该提醒归属的偏好开关；关闭对应开关后此条不再展示。 */
  channel: ReminderKey;
};

export function AlertsScreen({
  scenario,
  reminderSettings,
  onToggleSetting,
  onRestoreDefaults,
  onOpenDialog,
}: {
  scenario: Scenario;
  reminderSettings: Record<ReminderKey, boolean>;
  onToggleSetting: (key: ReminderKey, value: boolean) => void;
  onRestoreDefaults: () => void;
  onOpenDialog: (dialog: NonNullable<DialogState>) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>('today');

  const allAlerts: AlertItem[] = [
    {
      id: 'today',
      time: scenario.alertTime,
      title: scenario.alertTitle,
      body: scenario.alertBody,
      detail: scenario.reason,
      tone: scenario.tone,
      channel: 'anomaly',
    },
    {
      id: 'baseline',
      time: '昨天 22:00',
      title: '昨日结算已生成',
      body: '模拟用电 3.9 kWh，低于个人基线 7%。',
      detail: '日结结果只用于展示趋势与积分流程，不是供电账单。',
      tone: 'positive',
      channel: 'anomaly',
    },
    {
      id: 'challenge',
      time: '周一 08:30',
      title: '低碳挑战周开始了',
      body: '连续 7 天完成小行动，可点亮演示徽章。',
      detail: '挑战和徽章不会同步到学校系统，也不具备真实兑换价值。',
      tone: 'calm',
      channel: 'challenge',
    },
    {
      id: 'standby',
      time: '昨晚 23:40',
      title: '睡前待机检查',
      body: '睡前断开待机插排，深夜曲线会更平稳。',
      detail: '这是按你的提醒偏好生成的固定演示提示，并非检测到实际待机设备。',
      tone: 'calm',
      channel: 'standby',
    },
  ];
  const alerts = allAlerts.filter((alert) => reminderSettings[alert.channel]);
  const hasWarning = alerts.some((alert) => alert.tone === 'warning');

  const summaryTitle =
    alerts.length === 0
      ? '提醒已全部静音'
      : hasWarning
        ? '有 1 条提示需要看看'
        : '当前没有紧急事项';

  return (
    <View>
      <PageIntro
        eyebrow="提醒中心"
        title="提醒，也要说清为什么"
        description="每条提示都标明依据与边界，避免把仿真判断当成真实告警。"
      />

      <View
        accessible
        accessibilityLabel={`提醒概览：${summaryTitle}`}
        style={styles.alertSummary}
      >
        <View style={styles.alertSummaryIcon}>
          <Text style={styles.alertSummaryGlyph}>铃</Text>
        </View>
        <View style={sharedStyles.flexOne}>
          <Text style={styles.alertSummaryTitle}>{summaryTitle}</Text>
          <Text style={styles.alertSummaryBody}>系统通知未启用 · 仅展示应用内仿真提醒</Text>
        </View>
      </View>

      <SectionTitle eyebrow="最近提醒" title="点开即可查看解释" />
      {alerts.length === 0 ? (
        <EmptyState
          glyph="静"
          title="这里安静下来了"
          body="你已关闭全部提醒类型。重要的仿真状态仍会显示在首页的状态卡上，不会被错过。"
          actionLabel="恢复默认提醒"
          onAction={onRestoreDefaults}
        />
      ) : (
        <View style={styles.alertList}>
          {alerts.map((alert) => {
            const isExpanded = expanded === alert.id;
            const colors = toneColors(alert.tone);
            return (
              <PressableScale
                key={alert.id}
                accessibilityRole="button"
                accessibilityLabel={`${alert.title}，${isExpanded ? '收起解释' : '展开解释'}`}
                accessibilityState={{ expanded: isExpanded }}
                onPress={() => setExpanded(isExpanded ? null : alert.id)}
                style={[styles.alertCard, isExpanded && styles.alertCardExpanded]}
              >
                <View style={styles.alertHeader}>
                  <View style={[styles.alertDot, { backgroundColor: colors.foreground }]} />
                  <Text style={styles.alertTime}>{alert.time}</Text>
                  <Text style={[styles.expandMark, { color: colors.foreground }]}>
                    {isExpanded ? '−' : '+'}
                  </Text>
                </View>
                <Text style={styles.alertTitle}>{alert.title}</Text>
                <Text style={styles.alertBody}>{alert.body}</Text>
                {isExpanded ? (
                  <View style={[styles.alertExplanation, { backgroundColor: colors.background }]}>
                    <Text style={[styles.alertExplanationLabel, { color: colors.foreground }]}>
                      为什么收到这条提醒
                    </Text>
                    <Text style={styles.alertExplanationText}>{alert.detail}</Text>
                  </View>
                ) : null}
              </PressableScale>
            );
          })}
        </View>
      )}

      <SectionTitle eyebrow="提醒偏好" title="只保留对你有用的" />
      <Card>
        <ToggleRow
          title="用电状态提醒"
          description="今日状态、异常波动与昨日结算摘要"
          value={reminderSettings.anomaly}
          onValueChange={(value) => onToggleSetting('anomaly', value)}
          accessibilityLabel="切换用电状态提醒"
        />
        <View style={sharedStyles.rowDivider} />
        <ToggleRow
          title="挑战周提醒"
          description="挑战进度更新与每日打卡提示"
          value={reminderSettings.challenge}
          onValueChange={(value) => onToggleSetting('challenge', value)}
          accessibilityLabel="切换挑战周提醒"
        />
        <View style={sharedStyles.rowDivider} />
        <ToggleRow
          title="睡前待机提示"
          description="每晚提醒断开待机插排（默认关闭）"
          value={reminderSettings.standby}
          onValueChange={(value) => onToggleSetting('standby', value)}
          accessibilityLabel="切换睡前待机提示"
        />
        <Text style={sharedStyles.dataCaveat}>
          开关会立即影响上方列表，并保存在本机；演示版没有系统推送。
        </Text>
      </Card>

      <Card
        accessibilityLabel="查看提醒能力边界"
        onPress={() =>
          onOpenDialog({
            title: '提醒能力边界',
            body: '演示版没有申请系统通知权限，所有提醒都由内置场景即时生成，只会出现在这个页面。',
            bullets: [
              '没有真实宿舍电表接入',
              '不能用于电气安全判断',
              '没有后台推送或短信能力',
            ],
          })
        }
        style={styles.noticeCard}
      >
        <Text style={styles.noticeGlyph}>i</Text>
        <View style={sharedStyles.flexOne}>
          <Text style={styles.noticeTitle}>这不是安全告警系统</Text>
          <Text style={styles.noticeBody}>
            发现真实异味、火花或设备过热时，请立即联系宿管或专业人员。
          </Text>
        </View>
        <Text style={sharedStyles.chevron}>›</Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  alertSummary: {
    padding: 17,
    borderRadius: 19,
    backgroundColor: COLORS.dark,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  alertSummaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertSummaryGlyph: {
    color: COLORS.dark,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  alertSummaryTitle: {
    color: COLORS.white,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
  alertSummaryBody: {
    marginTop: 4,
    color: '#A8BFB5',
    fontSize: 10,
    lineHeight: 15,
  },
  alertList: {
    gap: 10,
  },
  alertCard: {
    padding: 17,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5EBE8',
    backgroundColor: COLORS.surface,
    ...cardShadow,
  },
  alertCardExpanded: {
    borderColor: '#CFE0D7',
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  alertDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  alertTime: {
    flex: 1,
    color: COLORS.subtle,
    fontSize: 10,
    lineHeight: 15,
  },
  expandMark: {
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '500',
  },
  alertTitle: {
    marginTop: 10,
    color: COLORS.ink,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '900',
  },
  alertBody: {
    marginTop: 4,
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  alertExplanation: {
    marginTop: 13,
    padding: 13,
    borderRadius: 13,
  },
  alertExplanationLabel: {
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '900',
  },
  alertExplanationText: {
    marginTop: 4,
    color: COLORS.ink,
    fontSize: 11,
    lineHeight: 18,
  },
  noticeCard: {
    marginTop: 16,
    padding: 15,
    borderRadius: 17,
    backgroundColor: COLORS.amberSoft,
    borderColor: '#F5DCCB',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  noticeGlyph: {
    width: 31,
    height: 31,
    borderRadius: 10,
    backgroundColor: COLORS.amber,
    color: COLORS.white,
    fontSize: 14,
    lineHeight: 31,
    textAlign: 'center',
    fontWeight: '900',
  },
  noticeTitle: {
    color: '#6B3C20',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '900',
  },
  noticeBody: {
    marginTop: 3,
    color: '#8C5A39',
    fontSize: 10,
    lineHeight: 16,
  },
});
