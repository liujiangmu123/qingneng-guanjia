import { useCallback, useEffect, useMemo } from 'react'
import type { ReactNode } from 'react'
import { findScenario, scenarios, type ReviewStatus } from '../data'
import { STORAGE_KEYS, type RoleId } from '../lib/constants'
import { clearDemoStorage } from '../lib/storage'
import { useMediaQuery } from '../lib/useMediaQuery'
import { usePersistentState } from '../lib/usePersistentState'
import { AppStateContext, DEFAULT_SETTINGS, type AppState, type Settings } from './app-state'

type TaskMap = Record<string, Record<string, boolean>>

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = usePersistentState<RoleId | null>(STORAGE_KEYS.role, null)
  const [scenarioId, setScenarioIdState] = usePersistentState<string>(
    STORAGE_KEYS.scenario,
    scenarios[0].id,
  )
  const [storedSettings, setSettings] = usePersistentState<Settings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS,
  )
  const [tasks, setTasks] = usePersistentState<TaskMap>(STORAGE_KEYS.tasks, {})
  const [reviewStatuses, setReviews] = usePersistentState<Record<string, ReviewStatus>>(
    STORAGE_KEYS.reviews,
    {},
  )
  const [readNotifications, setReadNotifications] = usePersistentState<
    Record<string, boolean>
  >(STORAGE_KEYS.notificationsRead, {})

  const settings = useMemo(
    () => ({ ...DEFAULT_SETTINGS, ...storedSettings }),
    [storedSettings],
  )

  const systemReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const reducedMotion = systemReducedMotion || settings.reduceMotion

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false'
  }, [reducedMotion])

  const scenario = useMemo(() => findScenario(scenarioId), [scenarioId])

  useEffect(() => {
    if (role === 'student' && scenario.audience === 'school') {
      setScenarioIdState('normal')
    }
  }, [role, scenario.audience, setScenarioIdState])

  const setRole = useCallback(
    (next: RoleId) => setRoleState(next),
    [setRoleState],
  )

  const setScenarioId = useCallback(
    (next: string) => setScenarioIdState(next),
    [setScenarioIdState],
  )

  const updateSettings = useCallback(
    (patch: Partial<Settings>) =>
      setSettings((current) => ({ ...DEFAULT_SETTINGS, ...current, ...patch })),
    [setSettings],
  )

  const completedTasks = useMemo(
    () => tasks[scenario.id] ?? {},
    [tasks, scenario.id],
  )

  const toggleTask = useCallback(
    (taskId: string) => {
      const scenarioTasks = tasks[scenario.id] ?? {}
      const completed = !scenarioTasks[taskId]
      setTasks({
        ...tasks,
        [scenario.id]: { ...scenarioTasks, [taskId]: completed },
      })
      return completed
    },
    [tasks, scenario.id, setTasks],
  )

  const setReviewStatus = useCallback(
    (eventId: string, status: ReviewStatus) => {
      setReviews((current) => ({
        ...current,
        [`${scenario.id}:${eventId}`]: status,
      }))
    },
    [scenario.id, setReviews],
  )

  const setNotificationRead = useCallback(
    (id: string, read: boolean) => {
      setReadNotifications((current) => {
        if (!read) {
          const next = { ...current }
          delete next[id]
          return next
        }
        return { ...current, [id]: true }
      })
    },
    [setReadNotifications],
  )

  const markNotificationsRead = useCallback(
    (ids: string[]) => {
      setReadNotifications((current) => {
        const next = { ...current }
        ids.forEach((id) => {
          next[id] = true
        })
        return next
      })
    },
    [setReadNotifications],
  )

  const resetDemo = useCallback(() => {
    clearDemoStorage()
    setRoleState(null)
    setScenarioIdState(scenarios[0].id)
    setSettings(DEFAULT_SETTINGS)
    setTasks({})
    setReviews({})
    setReadNotifications({})
  }, [
    setRoleState,
    setScenarioIdState,
    setSettings,
    setTasks,
    setReviews,
    setReadNotifications,
  ])

  const value = useMemo<AppState>(
    () => ({
      role,
      setRole,
      scenario,
      scenarioId: scenario.id,
      setScenarioId,
      settings,
      updateSettings,
      reducedMotion,
      systemReducedMotion,
      completedTasks,
      toggleTask,
      reviewStatuses,
      setReviewStatus,
      readNotifications,
      setNotificationRead,
      markNotificationsRead,
      resetDemo,
    }),
    [
      role,
      setRole,
      scenario,
      setScenarioId,
      settings,
      updateSettings,
      reducedMotion,
      systemReducedMotion,
      completedTasks,
      toggleTask,
      reviewStatuses,
      setReviewStatus,
      readNotifications,
      setNotificationRead,
      markNotificationsRead,
      resetDemo,
    ],
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}
