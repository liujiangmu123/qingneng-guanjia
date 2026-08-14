import pack from '../data/webDemoPack.json'

export const CARBON_FACTOR_KG_PER_KWH = 0.4471

export const CARBON_FACTOR_NOTE = '按甘肃电网排放因子估算'

export const PROTO_DATE_TEXT = pack.clock.dateText
export const PROTO_UPDATED_TEXT = pack.clock.updatedTo
export const PROTO_WEEK_RANGE_TEXT = pack.clock.weekRange
export const PROTO_MONTH_RANGE_TEXT = pack.clock.periodRange
export const SIMULATION_NOTE = pack.footnote as string

export const STORAGE_PREFIX = 'qng:'

export const STORAGE_KEYS = {
  role: 'qng:role',
  scenario: 'qng:scenario',
  settings: 'qng:settings',
  tasks: 'qng:tasks',
  reviews: 'qng:reviews',
  notificationsRead: 'qng:notifications-read',
} as const

export type RoleId = 'student' | 'dorm-manager' | 'logistics-admin'

export type RoleInfo = {
  id: RoleId
  label: string
  kicker: string
  description: string
  scope: string
  home: string
  visiblePages: string[]
}

export const ROLES: RoleInfo[] = [
  {
    id: 'student',
    label: '住宿学生',
    kicker: '学生',
    description: '看本寝今天用了多少、和自己比怎样、有没有要处理的提醒。',
    scope: '7号学生宿舍楼北楼 · 3层 · 7N-S14',
    home: '/student',
    visiblePages: ['我的用电', '通知', '报告', '数据说明'],
  },
  {
    id: 'dorm-manager',
    label: '宿管员',
    kicker: '宿管',
    description: '看本楼提醒，到现场核一下再确认。',
    scope: '7号学生宿舍楼北楼 · 1—6层',
    home: '/school',
    visiblePages: ['楼栋工作台', '通知', '报告', '数据说明'],
  },
  {
    id: 'logistics-admin',
    label: '后勤管理员',
    kicker: '后勤',
    description: '看全楼用电、待核查事项和活动前后变化。',
    scope: '7号学生宿舍楼北楼 · 1—6层',
    home: '/school',
    visiblePages: ['楼栋工作台', '通知', '报告', '数据说明'],
  },
]

export function getRoleInfo(roleId: RoleId | null): RoleInfo | null {
  if (!roleId) return null
  return ROLES.find((role) => role.id === roleId) ?? null
}

export function isManagerRole(roleId: RoleId | null): boolean {
  return roleId === 'dorm-manager' || roleId === 'logistics-admin'
}
