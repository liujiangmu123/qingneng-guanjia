import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CheckCheck,
  CircleAlert,
  Database,
  ListChecks,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { EmptyState } from '../components/EmptyState'
import { SeverityBadge } from '../components/SeverityBadge'
import {
  buildNotifications,
  notificationKindMeta,
  notificationKinds,
  type NotificationKind,
} from '../data'
import { usePageTitle } from '../lib/usePageTitle'
import { isKindEnabled, useAppState } from '../state/app-state'
import { useToast } from '../state/toast'

const kindIcons: Record<NotificationKind, typeof CircleAlert> = {
  alert: CircleAlert,
  task: ListChecks,
  activity: Trophy,
  system: Database,
}

export default function NotificationsPage() {
  const {
    scenario,
    role,
    settings,
    readNotifications,
    setNotificationRead,
    markNotificationsRead,
    reducedMotion,
  } = useAppState()
  const { showToast } = useToast()
  usePageTitle('通知中心')
  const [searchParams, setSearchParams] = useSearchParams()
  const [unreadOnly, setUnreadOnly] = useState(false)

  const kindParam = searchParams.get('type')
  const kindFilter: NotificationKind | 'all' = notificationKinds.includes(
    kindParam as NotificationKind,
  )
    ? (kindParam as NotificationKind)
    : 'all'

  const all = useMemo(() => buildNotifications(scenario, role), [scenario, role])
  const enabled = useMemo(
    () => all.filter((item) => isKindEnabled(settings, item.kind)),
    [all, settings],
  )
  const disabledKinds = notificationKinds.filter(
    (kind) => !isKindEnabled(settings, kind),
  )
  const unreadCount = enabled.filter((item) => !readNotifications[item.id]).length

  const filtered = enabled.filter(
    (item) =>
      (kindFilter === 'all' || item.kind === kindFilter) &&
      (!unreadOnly || !readNotifications[item.id]),
  )

  const setKindFilter = (kind: NotificationKind | 'all') => {
    const next = new URLSearchParams(searchParams)
    if (kind === 'all') next.delete('type')
    else next.set('type', kind)
    setSearchParams(next, { replace: true })
  }

  const markAll = () => {
    markNotificationsRead(enabled.map((item) => item.id))
    showToast({
      title: '已全部标为已读',
      description: `共处理 ${unreadCount} 条未读通知`,
      tone: 'success',
    })
  }

  const clearFilters = () => {
    setUnreadOnly(false)
    setKindFilter('all')
  }

  return (
    <div className="dashboard-page notifications-page page">
      <section className="dashboard-intro shell">
        <div>
          <p className="eyebrow eyebrow--compact">
            <span>通知中心 · NOTIFICATIONS</span>
            <i />
          </p>
          <h1>提醒，从解释开始。</h1>
          <p>
            按「{scenario.name}」场景生成 ·{' '}
            {unreadCount > 0 ? `${unreadCount} 条未读` : '全部已读'}
          </p>
        </div>
        <button
          type="button"
          className="button button--secondary"
          onClick={markAll}
          disabled={unreadCount === 0}
        >
          <CheckCheck size={16} aria-hidden="true" />
          全部标为已读
        </button>
      </section>

      <div className="shell notifications-content">
        <div className="notifications-toolbar">
          <div className="segmented-control" aria-label="阅读状态筛选">
            <button
              type="button"
              className={!unreadOnly ? 'is-active' : ''}
              aria-pressed={!unreadOnly}
              onClick={() => setUnreadOnly(false)}
            >
              全部
            </button>
            <button
              type="button"
              className={unreadOnly ? 'is-active' : ''}
              aria-pressed={unreadOnly}
              onClick={() => setUnreadOnly(true)}
            >
              仅未读{unreadCount > 0 ? ` · ${unreadCount}` : ''}
            </button>
          </div>
          <div className="filter-chips" role="group" aria-label="按类型筛选">
            <button
              type="button"
              className={kindFilter === 'all' ? 'is-active' : ''}
              aria-pressed={kindFilter === 'all'}
              onClick={() => setKindFilter('all')}
            >
              全部类型
            </button>
            {notificationKinds
              .filter((kind) => isKindEnabled(settings, kind))
              .map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className={kindFilter === kind ? 'is-active' : ''}
                  aria-pressed={kindFilter === kind}
                  onClick={() => setKindFilter(kind)}
                >
                  {notificationKindMeta[kind].label}
                </button>
              ))}
          </div>
        </div>

        {disabledKinds.length > 0 && enabled.length > 0 && (
          <div className="notifications-muted-note">
            <SlidersHorizontal size={14} aria-hidden="true" />
            <span>
              已在设置中关闭：
              {disabledKinds
                .map((kind) => notificationKindMeta[kind].label)
                .join('、')}
            </span>
            <Link to="/settings">调整提醒偏好</Link>
          </div>
        )}

        {enabled.length === 0 ? (
          <div className="panel notifications-panel">
            <EmptyState
              art="bell"
              title="提醒均已关闭"
              description="你在设置中关闭了全部提醒类型，通知中心暂时保持安静。"
              action={
                <Link className="button button--secondary button--small" to="/settings">
                  前往设置
                </Link>
              }
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="panel notifications-panel">
            {unreadOnly ? (
              <EmptyState
                art="leaf"
                title="全部处理完毕"
                description="当前筛选下没有未读通知，可以安心回到仪表盘。"
                action={
                  <button
                    type="button"
                    className="button button--secondary button--small"
                    onClick={() => setUnreadOnly(false)}
                  >
                    查看全部通知
                  </button>
                }
              />
            ) : (
              <EmptyState
                art="search"
                title="没有匹配的通知"
                description="试试切换类型，或清除当前筛选条件。"
                action={
                  <button
                    type="button"
                    className="button button--secondary button--small"
                    onClick={clearFilters}
                  >
                    清除筛选
                  </button>
                }
              />
            )}
          </div>
        ) : (
          <div className="notification-list">
            <AnimatePresence initial={false}>
              {filtered.map((item) => {
                const Icon = kindIcons[item.kind]
                const isRead = Boolean(readNotifications[item.id])
                return (
                  <motion.article
                    key={item.id}
                    className={`notification-card notification-card--${item.kind} ${isRead ? '' : 'is-unread'}`}
                    layout={!reducedMotion}
                    initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: reducedMotion ? 0 : 0.14 } }}
                    transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    <span className="notification-card__icon" aria-hidden="true">
                      <Icon size={17} />
                    </span>
                    <div className="notification-card__body">
                      <div className="notification-card__title">
                        <strong>{item.title}</strong>
                        {item.severity && <SeverityBadge value={item.severity} />}
                      </div>
                      <p>{item.body}</p>
                      <div className="notification-card__meta">
                        <span>{item.time}</span>
                        <span>{notificationKindMeta[item.kind].label}</span>
                        <span>{scenario.shortName}场景</span>
                      </div>
                    </div>
                    <div className="notification-card__actions">
                      {item.link && (
                        <Link
                          className="notification-card__link"
                          to={item.link.to}
                          onClick={() => setNotificationRead(item.id, true)}
                        >
                          {item.link.label}
                        </Link>
                      )}
                      <button
                        type="button"
                        className="notification-card__toggle"
                        onClick={() => setNotificationRead(item.id, !isRead)}
                      >
                        {isRead ? '标为未读' : '标为已读'}
                      </button>
                    </div>
                    {!isRead && (
                      <span className="notification-card__dot" aria-hidden="true" />
                    )}
                  </motion.article>
                )
              })}
            </AnimatePresence>
          </div>
        )}

        <p className="notifications-boundary">
          通知由当前仿真场景确定性生成，仅用于演示提醒流转；不代表真实推送、真实事件或真实处置记录。
        </p>
      </div>
    </div>
  )
}
