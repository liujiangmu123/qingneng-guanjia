import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Bell, ChevronDown, Database, Menu, Settings, UserRound, X } from 'lucide-react'
import { buildNotifications, visibleScenarios } from '../data'
import { getRoleInfo, isManagerRole } from '../lib/constants'
import { isKindEnabled, useAppState } from '../state/app-state'
import { BrandMark } from './BrandMark'

type NavItem = { to: string; label: string; end: boolean }

export function AppHeader() {
  const {
    scenario,
    setScenarioId,
    role,
    settings,
    readNotifications,
  } = useAppState()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  const roleInfo = getRoleInfo(role)
  const manager = isManagerRole(role)

  const navItems: NavItem[] = [
    { to: '/', label: '首页', end: true },
    manager
      ? { to: '/school', label: '学校管理端', end: false }
      : { to: '/student', label: '学生端', end: false },
    { to: '/report', label: '周期报告', end: false },
    { to: '/data', label: '数据与隐私', end: false },
  ]

  const mobileExtras: NavItem[] = [
    { to: '/notifications', label: '通知中心', end: false },
    { to: '/settings', label: '设置', end: false },
    { to: '/welcome', label: '切换演示身份', end: false },
  ]

  const unreadCount = useMemo(() => {
    const notifications = buildNotifications(scenario, role)
    return notifications.filter(
      (item) => isKindEnabled(settings, item.kind) && !readNotifications[item.id],
    ).length
  }, [scenario, role, settings, readNotifications])

  const renderNavLinks = (items: NavItem[]) =>
    items.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}
      >
        {item.label}
      </NavLink>
    ))

  return (
    <>
      <header className="site-header">
        <div className="site-header__inner">
          <Link className="brand" to="/" aria-label="青能管家首页">
            <BrandMark />
            <span>
              <strong>青能管家</strong>
              <small>高校宿舍低碳生活助手</small>
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="主导航">
            {renderNavLinks(navItems)}
          </nav>

          <div className="header-actions">
            <span className="prototype-badge">
              <Database size={13} aria-hidden="true" />
              原型仿真 · {scenario.clock.date}
            </span>
            <NavLink
              className={({ isActive }) =>
                isActive ? 'icon-button is-active' : 'icon-button'
              }
              to="/notifications"
              aria-label={
                unreadCount > 0 ? `通知中心，${unreadCount} 条未读` : '通知中心'
              }
              title="通知中心"
            >
              <Bell size={18} aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="icon-button__badge" aria-hidden="true">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </NavLink>
            <NavLink
              className={({ isActive }) =>
                isActive ? 'icon-button is-active' : 'icon-button'
              }
              to="/settings"
              aria-label="设置"
              title="设置"
            >
              <Settings size={18} aria-hidden="true" />
            </NavLink>
            {roleInfo && (
              <Link
                className="role-chip"
                to="/welcome"
                title="切换演示身份"
                aria-label={`当前身份：${roleInfo.label}，点击切换演示身份`}
              >
                <UserRound size={14} aria-hidden="true" />
                <span>{roleInfo.label}</span>
              </Link>
            )}
            <button
              className="menu-button"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={menuOpen ? '关闭导航菜单' : '打开导航菜单'}
              onClick={() => setMenuOpen((current) => !current)}
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav id="mobile-navigation" className="mobile-nav" aria-label="移动端主导航">
            {renderNavLinks([...navItems, ...mobileExtras])}
          </nav>
        )}
      </header>

      <div className="scenario-bar">
        <div className="scenario-bar__inner">
          <div className="scenario-context">
            <span className="scenario-context__label">
              演示日期 {scenario.clock.dateText} {scenario.clock.weekday}
            </span>
            <strong>{scenario.name}</strong>
            <span>{scenario.description}</span>
          </div>
          <label className="scenario-select">
            <span>切换仿真场景</span>
            <select
              value={scenario.id}
              onChange={(event) => setScenarioId(event.target.value)}
            >
              {visibleScenarios(role).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </label>
        </div>
      </div>
    </>
  )
}
