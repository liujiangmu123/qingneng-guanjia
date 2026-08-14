import { createContext, useContext } from 'react'
import type { RoleId } from '../lib/constants'
import type { NotificationKind, ReviewStatus, Scenario } from '../data'

export type Settings = {
  nickname: string
  reduceMotion: boolean
  notifyAlert: boolean
  notifyTask: boolean
  notifyActivity: boolean
  notifySystem: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  nickname: '小青',
  reduceMotion: false,
  notifyAlert: true,
  notifyTask: true,
  notifyActivity: true,
  notifySystem: true,
}

export function isKindEnabled(settings: Settings, kind: NotificationKind): boolean {
  if (kind === 'alert') return settings.notifyAlert
  if (kind === 'task') return settings.notifyTask
  if (kind === 'activity') return settings.notifyActivity
  return settings.notifySystem
}

export type AppState = {
  role: RoleId | null
  setRole: (role: RoleId) => void
  scenario: Scenario
  scenarioId: string
  setScenarioId: (id: string) => void
  settings: Settings
  updateSettings: (patch: Partial<Settings>) => void
  reducedMotion: boolean
  systemReducedMotion: boolean
  completedTasks: Record<string, boolean>
  toggleTask: (taskId: string) => boolean
  reviewStatuses: Record<string, ReviewStatus>
  setReviewStatus: (eventId: string, status: ReviewStatus) => void
  readNotifications: Record<string, boolean>
  setNotificationRead: (id: string, read: boolean) => void
  markNotificationsRead: (ids: string[]) => void
  resetDemo: () => void
}

export const AppStateContext = createContext<AppState | null>(null)

export function useAppState(): AppState {
  const context = useContext(AppStateContext)
  if (!context) throw new Error('useAppState 必须在 AppStateProvider 内使用')
  return context
}
