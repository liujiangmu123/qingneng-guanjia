import pack from '../data/webDemoPack.json'

export const CARBON_FACTOR_KG_PER_KWH = 0.4471

export const CARBON_FACTOR_NOTE =
  '按甘肃 2023 年电力平均排放因子 0.4471 kgCO₂/kWh 估算，仅作教育性换算'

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
    kicker: 'FOR STUDENTS',
    description: '查看本寝用电反馈、异常解释、轻任务与积分成长。',
    scope: '7号学生宿舍楼北楼 · 3 层 · 7N-S14 寝（仿真样本）',
    home: '/student',
    visiblePages: ['学生端', '通知中心', '周期报告', '数据与隐私'],
  },
  {
    id: 'dorm-manager',
    label: '宿管员',
    kicker: 'FOR DORM STAFF',
    description: '关注负责楼栋的异常提醒，按流程完成现场复核。',
    scope: '负责楼栋：7号学生宿舍楼北楼（36 间宿舍仿真样本）',
    home: '/school',
    visiblePages: ['学校管理端', '通知中心', '周期报告', '数据与隐私'],
  },
  {
    id: 'logistics-admin',
    label: '后勤管理员',
    kicker: 'FOR CAMPUS OPS',
    description: '纵览宿舍区用能态势、活动效果观察与数据质量。',
    scope: '7号学生宿舍楼北楼 · 1—6 层（36 间仿真样本）',
    home: '/school',
    visiblePages: ['学校管理端', '通知中心', '周期报告', '数据与隐私'],
  },
]

export function getRoleInfo(roleId: RoleId | null): RoleInfo | null {
  if (!roleId) return null
  return ROLES.find((role) => role.id === roleId) ?? null
}

export function isManagerRole(roleId: RoleId | null): boolean {
  return roleId === 'dorm-manager' || roleId === 'logistics-admin'
}
