import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '../components/ActionButton';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { Card } from '../components/Card';
import { PageIntro } from '../components/PageIntro';
import { PressableScale } from '../components/PressableScale';
import { SectionTitle } from '../components/SectionTitle';
import { SegmentedControl } from '../components/SegmentedControl';
import { Tag } from '../components/Tag';
import { challengeDays, CHALLENGE_TOTAL_DAYS, CHECK_IN_POINTS, TASKS } from '../data/tasks';
import { COLORS, sharedStyles } from '../theme';
import type { DialogState } from '../types';

export function TasksScreen({
  totalPoints,
  completedTasks,
  checkedIn,
  onToggleTask,
  onCheckIn,
  onOpenDialog,
}: {
  totalPoints: number;
  completedTasks: Record<string, boolean>;
  checkedIn: boolean;
  onToggleTask: (id: string) => void;
  onCheckIn: () => void;
  onOpenDialog: (dialog: NonNullable<DialogState>) => void;
}) {
  const [view, setView] = useState<'tasks' | 'history'>('tasks');
  const completedCount = TASKS.filter((task) => completedTasks[task.id]).length;
  const allDone = completedCount === TASKS.length;
  const days = challengeDays(checkedIn);

  const history = [
    ...(checkedIn
      ? [{ id: 'checkin', title: '挑战周今日打卡', time: '刚刚', points: CHECK_IN_POINTS }]
      : []),
    ...TASKS.filter((task) => completedTasks[task.id]).map((task) => ({
      id: task.id,
      title: task.title,
      time: '刚刚',
      points: task.points,
    })),
    { id: 'yesterday', title: '昨日低于个人基线', time: '昨天 22:05', points: 15 },
    { id: 'quiz', title: '完成低碳知识问答', time: '周二 19:20', points: 10 },
    { id: 'week', title: '连续节能 3 天', time: '周一 08:10', points: 30 },
  ];

  return (
    <View>
      <PageIntro
        eyebrow="低碳行动"
        title="小任务，也能看见积累"
        description="任务、打卡与积分会保存在本机，重启应用后仍在。"
      />

      <View style={styles.pointsHero}>
        <View style={styles.pointsOrb} />
        <View style={styles.pointsTop}>
          <View>
            <Text style={styles.pointsLabel}>我的低碳积分</Text>
            <AnimatedNumber
              accessibilityLabel={`我的低碳积分 ${totalPoints} 分`}
              format={(value) => Math.round(value).toLocaleString('zh-CN')}
              style={styles.pointsValue}
              value={totalPoints}
            />
          </View>
          <View style={styles.pointsBadge}>
            <Text style={styles.pointsBadgeGlyph}>星</Text>
          </View>
        </View>
        <Text style={styles.pointsCaption}>原型积分不可兑换，不对应真实权益</Text>
      </View>

      <Card style={styles.weekCard}>
        <View style={styles.weekTop}>
          <View>
            <Text style={styles.challengeOverline}>校园低碳挑战周</Text>
            <Text style={styles.weekTitle}>把低碳习惯坚持 7 天</Text>
          </View>
          <Tag label={`${days}/${CHALLENGE_TOTAL_DAYS} 天`} tone="positive" />
        </View>
        <View style={styles.dayDots}>
          {['一', '二', '三', '四', '五', '六', '日'].map((day, index) => {
            const done = index < days;
            return (
              <View key={day} style={styles.dayItem}>
                <View style={[styles.dayCircle, done && styles.dayCircleDone]}>
                  <Text style={[styles.dayCircleText, done && styles.dayCircleTextDone]}>
                    {done ? '✓' : day}
                  </Text>
                </View>
                <Text style={styles.dayLabel}>{day}</Text>
              </View>
            );
          })}
        </View>
        <View style={styles.weekFooter}>
          <Text style={styles.weekHint}>
            {checkedIn ? '今天已打卡，明天继续保持' : '今天完成任意节能行动即可打卡'}
          </Text>
          <ActionButton
            label={checkedIn ? '今日已打卡' : `今日打卡 +${CHECK_IN_POINTS}`}
            disabled={checkedIn}
            onPress={onCheckIn}
          />
        </View>
      </Card>

      <SegmentedControl
        accessibilityLabel="切换任务与积分记录"
        options={[
          { key: 'tasks' as const, label: `今日任务 ${completedCount}/${TASKS.length}` },
          { key: 'history' as const, label: '积分记录' },
        ]}
        value={view}
        onChange={setView}
      />

      {view === 'tasks' ? (
        <View style={styles.taskList}>
          {TASKS.map((task) => {
            const done = Boolean(completedTasks[task.id]);
            return (
              <Card
                key={task.id}
                accessibilityLabel={`${task.title}，${done ? '已完成，点按可取消' : `完成可得 ${task.points} 积分`}`}
                onPress={() => onToggleTask(task.id)}
                style={[styles.taskCard, done && styles.taskCardDone]}
              >
                <View style={[styles.taskGlyph, done && styles.taskGlyphDone]}>
                  <Text style={[styles.taskGlyphText, done && styles.taskGlyphTextDone]}>
                    {done ? '✓' : task.glyph}
                  </Text>
                </View>
                <View style={sharedStyles.flexOne}>
                  <Text style={[sharedStyles.cardTitle, done && styles.completedText]}>
                    {task.title}
                  </Text>
                  <Text style={sharedStyles.cardDescription}>{task.description}</Text>
                </View>
                <View style={[styles.pointPill, done && styles.pointPillDone]}>
                  <Text style={[styles.pointPillText, done && styles.pointPillTextDone]}>
                    {done ? '已完成' : `+${task.points}`}
                  </Text>
                </View>
              </Card>
            );
          })}
          {allDone ? (
            <View style={styles.allDoneBanner}>
              <Text style={styles.allDoneGlyph}>叶</Text>
              <Text style={styles.allDoneText}>
                今日任务全部完成，积分已记入本机。明天会有同样的三件小事等你。
              </Text>
            </View>
          ) : null}
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="查看积分规则"
            onPress={() =>
              onOpenDialog({
                title: '原型积分规则',
                body: '积分只用于演示激励流程，任务可以反复取消和完成，以便展示界面状态。',
                bullets: [
                  '不上传、不排行、不兑换',
                  '任务节电量不作真实核算',
                  '在“我的”页可一键重置演示数据',
                ],
              })
            }
            pressedOpacity={0.55}
            scaleTo={0.98}
            style={styles.rulesLink}
          >
            <Text style={styles.rulesLinkText}>积分是怎样计算的？  ›</Text>
          </PressableScale>
        </View>
      ) : (
        <Card>
          {history.map((entry, index) => (
            <View
              key={entry.id}
              style={[styles.historyRow, index < history.length - 1 && sharedStyles.rowDivider]}
            >
              <View style={styles.historyIcon}>
                <Text style={styles.historyIconText}>+</Text>
              </View>
              <View style={sharedStyles.flexOne}>
                <Text style={styles.historyTitle}>{entry.title}</Text>
                <Text style={styles.historyTime}>{entry.time}</Text>
              </View>
              <Text style={styles.historyPoints}>+{entry.points}</Text>
            </View>
          ))}
          <Text style={sharedStyles.dataCaveat}>以上均为原型积分记录，不对应真实账户。</Text>
        </Card>
      )}

      <SectionTitle eyebrow="说明" title="积分如何持久保存？" />
      <Card>
        <Text style={styles.storageNote}>
          任务完成状态与打卡记录只保存在这台设备的本地存储中，不会上传到任何服务器。卸载应用或在“我的”页选择“重置演示数据”即可清除。
        </Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  pointsHero: {
    padding: 21,
    borderRadius: 24,
    backgroundColor: COLORS.green,
    overflow: 'hidden',
  },
  pointsOrb: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    right: -40,
    top: -70,
    backgroundColor: 'rgba(200,233,107,0.16)',
  },
  pointsTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pointsLabel: {
    color: '#D8E9E1',
    fontSize: 12,
    lineHeight: 17,
  },
  pointsValue: {
    marginTop: 4,
    color: COLORS.white,
    fontSize: 42,
    lineHeight: 49,
    fontWeight: '900',
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  pointsBadge: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: COLORS.lime,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '5deg' }],
  },
  pointsBadgeGlyph: {
    color: COLORS.dark,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
  },
  pointsCaption: {
    marginTop: 9,
    color: '#B7CEC4',
    fontSize: 10,
    lineHeight: 15,
  },
  weekCard: {
    marginTop: 14,
    marginBottom: 20,
  },
  weekTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  challengeOverline: {
    color: COLORS.green,
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  weekTitle: {
    marginTop: 4,
    color: COLORS.ink,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '900',
  },
  dayDots: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  dayItem: {
    flex: 1,
    alignItems: 'center',
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#EEF2F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleDone: {
    backgroundColor: COLORS.green,
  },
  dayCircleText: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
  },
  dayCircleTextDone: {
    color: COLORS.white,
  },
  dayLabel: {
    marginTop: 5,
    color: COLORS.subtle,
    fontSize: 9,
    lineHeight: 13,
  },
  weekFooter: {
    marginTop: 19,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weekHint: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
  },
  taskList: {
    gap: 10,
  },
  taskCard: {
    padding: 15,
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  taskCardDone: {
    backgroundColor: '#F3F8F5',
    borderColor: '#CFE4D9',
  },
  taskGlyph: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskGlyphDone: {
    backgroundColor: COLORS.green,
  },
  taskGlyphText: {
    color: COLORS.greenDark,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
  },
  taskGlyphTextDone: {
    color: COLORS.white,
  },
  completedText: {
    color: COLORS.greenDark,
  },
  pointPill: {
    minWidth: 48,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: COLORS.limeSoft,
    alignItems: 'center',
  },
  pointPillDone: {
    backgroundColor: COLORS.greenSoft,
  },
  pointPillText: {
    color: COLORS.greenDark,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '900',
  },
  pointPillTextDone: {
    color: COLORS.green,
    fontSize: 9,
  },
  allDoneBanner: {
    padding: 14,
    borderRadius: 15,
    backgroundColor: COLORS.greenSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  allDoneGlyph: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.green,
    color: COLORS.white,
    fontSize: 13,
    lineHeight: 30,
    textAlign: 'center',
    fontWeight: '900',
  },
  allDoneText: {
    flex: 1,
    color: COLORS.greenDark,
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '700',
  },
  rulesLink: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rulesLinkText: {
    color: COLORS.green,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
  },
  historyRow: {
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyIconText: {
    color: COLORS.green,
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '900',
  },
  historyTitle: {
    color: COLORS.ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  historyTime: {
    marginTop: 3,
    color: COLORS.subtle,
    fontSize: 10,
    lineHeight: 14,
  },
  historyPoints: {
    color: COLORS.green,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  storageNote: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
  },
});
