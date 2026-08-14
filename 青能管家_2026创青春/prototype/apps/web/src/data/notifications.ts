import { isManagerRole, type RoleId } from '../lib/constants'
import type { Scenario } from './types'

export type NotificationKind = 'alert' | 'task' | 'activity' | 'system'

export type AppNotification = {
  id: string
  kind: NotificationKind
  title: string
  body: string
  time: string
  severity?: '高' | '中' | '低'
  link?: { to: string; label: string }
}

export const notificationKindMeta: Record<
  NotificationKind,
  { label: string; settingLabel: string }
> = {
  alert: { label: '异常提醒', settingLabel: '异常与风险提醒' },
  task: { label: '任务提醒', settingLabel: '每日任务提醒' },
  activity: { label: '活动通知', settingLabel: '低碳活动通知' },
  system: { label: '系统通知', settingLabel: '系统与报告通知' },
}

export const notificationKinds: NotificationKind[] = [
  'alert',
  'task',
  'activity',
  'system',
]

function studentNotifications(scenario: Scenario): AppNotification[] {
  const list: AppNotification[] = []
  const anomaly = scenario.student.anomaly

  if (anomaly.severity === '需留意') {
    list.push({
      id: `${scenario.id}:student-anomaly`,
      kind: 'alert',
      severity: scenario.id === 'surge-power-cut' ? '高' : '中',
      title: anomaly.title,
      body: `${anomaly.period} · ${anomaly.change}。${anomaly.explanation}`,
      time: `${scenario.clock.date} ${scenario.clock.updatedTo}`,
      link: { to: '/student', label: '查看异常解释' },
    })
  } else {
    list.push({
      id: `${scenario.id}:student-anomaly-ok`,
      kind: 'alert',
      severity: '低',
      title: anomaly.title,
      body: `${anomaly.change}。${anomaly.explanation}`,
      time: `${scenario.clock.date} ${scenario.clock.updatedTo}`,
      link: { to: '/student', label: '查看今日反馈' },
    })
  }

  const totalPoints = scenario.student.tasks.reduce(
    (total, task) => total + task.points,
    0,
  )
  list.push({
    id: `${scenario.id}:tasks-refresh`,
    kind: 'task',
    title: '今日行动建议已更新',
    body: `共 ${scenario.student.tasks.length} 项轻任务，全部完成可获得 ${totalPoints} 积分。建议只挑一件今天能做到的小事。`,
    time: `${scenario.clock.date} 08:00`,
    link: { to: '/student', label: '去完成任务' },
  })

  if (scenario.id === 'task-improvement') {
    list.push({
      id: `${scenario.id}:task-week`,
      kind: 'activity',
      title: '低碳挑战周进行中',
      body: '你所在宿舍保持在目标区间内。活动效果为仿真观察，不构成真实节能结论。',
      time: `${scenario.clock.date} 12:00`,
      link: { to: '/report', label: '查看周期观察' },
    })
  } else {
    const activity = scenario.school.activities[0]
    list.push({
      id: `${scenario.id}:activity-open`,
      kind: 'activity',
      title: `「${activity.name}」开放参与`,
      body: `${activity.period}。参与后将以匿名昵称展示改善情况，随时可退出。`,
      time: `${scenario.clock.date} 前一日 18:00`,
      link: { to: '/report', label: '了解活动观察' },
    })
  }

  if (scenario.id === 'data-quality') {
    list.push({
      id: `${scenario.id}:quality-hold`,
      kind: 'system',
      title: '部分时段数据暂不参与计算',
      body: '14:15—14:30 读数出现跳变，更接近采集异常；该时段已暂停参与积分与建议计算。',
      time: `${scenario.clock.date} 14:30`,
      link: { to: '/data', label: '了解数据边界' },
    })
  }

  list.push({
    id: `${scenario.id}:weekly-report`,
    kind: 'system',
    title: '本周期仿真报告已生成',
    body: '汇总本周用电、改善与积分情况。报告来自同一套场景化仿真，不代表真实成效。',
    time: `${scenario.clock.date} 07:30`,
    link: { to: '/report', label: '打开周期报告' },
  })

  return list
}

function managerNotifications(scenario: Scenario): AppNotification[] {
  const list: AppNotification[] = scenario.school.events.map((event) => ({
    id: `${scenario.id}:event-${event.id}`,
    kind: 'alert',
    severity: event.severity,
    title: event.title,
    body: `${event.location} · 读数 ${event.value}，参考 ${event.baseline}。${event.explanation}`,
    time: event.time,
    link: { to: '/school', label: '进入人工复核' },
  }))

  if (scenario.id === 'data-quality') {
    list.push({
      id: `${scenario.id}:quality-strip`,
      kind: 'system',
      title: '部分时段已标记数据质量',
      body: '采集跳变已隔离，相关数值不进入成效与积分计算，请优先核对采集链路。',
      time: `演示日 ${scenario.clock.date} 14:30`,
      link: { to: '/data', label: '查看口径说明' },
    })
  }

  const activity = scenario.school.activities[0]
  list.push({
    id: `${scenario.id}:activity-observe`,
    kind: 'activity',
    title: `「${activity.name}」前后对比可查看`,
    body: `${activity.period} · 仿真参与 ${activity.participants.toLocaleString('zh-CN')} 人（18 间寝室）。已做同周期校正，仍不构成因果证明。`,
    time: `${scenario.clock.date} 09:00`,
    link: { to: '/school', label: '查看活动观察' },
  })

  list.push({
    id: `${scenario.id}:weekly-report`,
    kind: 'system',
    title: '7号宿舍楼周期仿真报告已生成',
    body: '汇总本周期 7 号楼用电、事件复核与活动效果。报告来自同一套场景化仿真。',
    time: `${scenario.clock.date} 07:30`,
    link: { to: '/report', label: '打开周期报告' },
  })

  return list
}

export function buildNotifications(
  scenario: Scenario,
  role: RoleId | null,
): AppNotification[] {
  if (isManagerRole(role)) return managerNotifications(scenario)
  return studentNotifications(scenario)
}
