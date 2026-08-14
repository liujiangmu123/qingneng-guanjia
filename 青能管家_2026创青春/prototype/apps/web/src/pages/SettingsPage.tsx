import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRightLeft,
  BellRing,
  Database,
  Info,
  Sparkles,
  Trash2,
  UserRound,
  Wind,
} from 'lucide-react'
import { Switch } from '../components/Switch'
import { notificationKindMeta } from '../data'
import { getRoleInfo } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'
import { useAppState, type Settings } from '../state/app-state'
import { useToast } from '../state/toast'

type NotifyKey = 'notifyAlert' | 'notifyTask' | 'notifyActivity' | 'notifySystem'

const notifyRows: Array<{ key: NotifyKey; label: string; description: string }> = [
  {
    key: 'notifyAlert',
    label: notificationKindMeta.alert.settingLabel,
    description: '用电偏离历史基线或出现数据质量问题时提醒，附判断依据。',
  },
  {
    key: 'notifyTask',
    label: notificationKindMeta.task.settingLabel,
    description: '每日行动建议更新时提示，低打扰，可随时关闭。',
  },
  {
    key: 'notifyActivity',
    label: notificationKindMeta.activity.settingLabel,
    description: '低碳挑战、活动报名与前后观察结果的相关通知。',
  },
  {
    key: 'notifySystem',
    label: notificationKindMeta.system.settingLabel,
    description: '周期报告生成、数据口径变化等系统层面的消息。',
  },
]

export default function SettingsPage() {
  const { role, settings, updateSettings, systemReducedMotion, resetDemo } =
    useAppState()
  const { showToast } = useToast()
  const navigate = useNavigate()
  usePageTitle('设置')
  const roleInfo = getRoleInfo(role)
  const [nickname, setNickname] = useState(settings.nickname)
  const [armedReset, setArmedReset] = useState(false)

  useEffect(() => {
    setNickname(settings.nickname)
  }, [settings.nickname])

  useEffect(() => {
    if (!armedReset) return
    const timer = window.setTimeout(() => setArmedReset(false), 5000)
    return () => window.clearTimeout(timer)
  }, [armedReset])

  const toggleNotify = (key: NotifyKey, label: string, next: boolean) => {
    const patch: Partial<Settings> = { [key]: next }
    updateSettings(patch)
    showToast({
      title: next ? `已开启${label}` : `已关闭${label}`,
      description: '偏好已保存到本机浏览器',
      tone: 'info',
    })
  }

  const saveNickname = () => {
    const trimmed = nickname.trim().slice(0, 12)
    if (!trimmed) {
      showToast({
        title: '昵称不能为空',
        description: '请输入 1—12 个字符的匿名昵称',
        tone: 'warn',
      })
      return
    }
    updateSettings({ nickname: trimmed })
    setNickname(trimmed)
    showToast({
      title: '昵称已保存',
      description: `之后将以「${trimmed}」称呼你`,
      tone: 'success',
    })
  }

  const toggleReduceMotion = (next: boolean) => {
    updateSettings({ reduceMotion: next })
    showToast({
      title: next ? '已减少动效' : '已恢复完整动效',
      description: next
        ? '页面过渡与数字滚动动画将被跳过'
        : '仍会遵循系统的减少动态效果偏好',
      tone: 'info',
    })
  }

  const handleReset = () => {
    if (!armedReset) {
      setArmedReset(true)
      return
    }
    resetDemo()
    showToast({
      title: '本机记录已清除',
      description: '身份、任务、复核与通知状态已重置',
      tone: 'info',
    })
    navigate('/welcome', { replace: true })
  }

  return (
    <div className="dashboard-page settings-page page">
      <section className="dashboard-intro shell">
        <div>
          <p className="eyebrow eyebrow--compact">
            <span>设置</span>
            <i />
          </p>
          <h1>按自己习惯来。</h1>
          <p>这些选项只存在这台设备上。</p>
        </div>
      </section>

      <div className="shell settings-grid">
        <section className="panel settings-panel" aria-labelledby="identity-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">身份</span>
              <h2 id="identity-heading">当前身份</h2>
            </div>
            <UserRound size={20} aria-hidden="true" />
          </div>
          {roleInfo ? (
            <div className="identity-summary">
              <strong>{roleInfo.label}</strong>
              <span>{roleInfo.scope}</span>
              <div className="identity-summary__pages">
                {roleInfo.visiblePages.map((page) => (
                  <i key={page}>{page}</i>
                ))}
              </div>
            </div>
          ) : (
            <p className="settings-empty-hint">还没选择身份。</p>
          )}
          <Link className="button button--secondary button--small" to="/welcome">
            <ArrowRightLeft size={15} aria-hidden="true" />
            切换身份
          </Link>
        </section>

        <section className="panel settings-panel" aria-labelledby="notify-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">提醒</span>
              <h2 id="notify-heading">哪些提醒对你有用？</h2>
            </div>
            <BellRing size={20} aria-hidden="true" />
          </div>
          <div className="setting-rows">
            {notifyRows.map((row) => (
              <div className="setting-row" key={row.key}>
                <div>
                  <strong>{row.label}</strong>
                  <span>{row.description}</span>
                </div>
                <Switch
                  checked={settings[row.key]}
                  onChange={(next) => toggleNotify(row.key, row.label, next)}
                  ariaLabel={row.label}
                />
              </div>
            ))}
          </div>
          <p className="setting-footnote">
            关闭后，对应类型不再出现在通知中心与未读角标中。
          </p>
        </section>

        <section className="panel settings-panel" aria-labelledby="profile-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">称呼</span>
              <h2 id="profile-heading">匿名昵称</h2>
            </div>
            <Sparkles size={20} aria-hidden="true" />
          </div>
          <div className="nickname-field">
            <label htmlFor="nickname-input">昵称（1—12 个字符）</label>
            <div className="nickname-field__controls">
              <input
                id="nickname-input"
                type="text"
                value={nickname}
                maxLength={12}
                autoComplete="off"
                onChange={(event) => setNickname(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') saveNickname()
                }}
              />
              <button
                type="button"
                className="button button--primary button--small"
                onClick={saveNickname}
                disabled={nickname.trim() === settings.nickname || !nickname.trim()}
              >
                保存昵称
              </button>
            </div>
          </div>
          <p className="setting-footnote">
            只用来打招呼，不会当成真实姓名。
          </p>
        </section>

        <section className="panel settings-panel" aria-labelledby="motion-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">动效</span>
              <h2 id="motion-heading">动效强度</h2>
            </div>
            <Wind size={20} aria-hidden="true" />
          </div>
          <div className="setting-rows">
            <div className="setting-row">
              <div>
                <strong>减少动效</strong>
                <span>跳过页面过渡、数字滚动与图表动画，立即呈现最终状态。</span>
              </div>
              <Switch
                checked={systemReducedMotion || settings.reduceMotion}
                onChange={toggleReduceMotion}
                ariaLabel="减少动效"
                disabled={systemReducedMotion}
              />
            </div>
          </div>
          {systemReducedMotion && (
            <p className="setting-footnote setting-footnote--info">
              <Info size={13} aria-hidden="true" />
              检测到系统已开启「减少动态效果」，站点将始终遵循系统偏好。
            </p>
          )}
        </section>

        <section className="panel settings-panel settings-panel--danger" aria-labelledby="data-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">本机</span>
              <h2 id="data-heading">清除本机记录</h2>
            </div>
            <Database size={20} aria-hidden="true" />
          </div>
          <p className="settings-data-copy">
            身份、当前记录、任务勾选、复核和已读通知都存在这台设备上。清掉之后会回到选择身份页。
          </p>
          <button
            type="button"
            className={`button button--coral ${armedReset ? 'is-armed' : ''}`}
            aria-live="polite"
            onClick={handleReset}
          >
            <Trash2 size={16} aria-hidden="true" />
            {armedReset ? '再点一次确认清除' : '清除本机记录'}
          </button>
          <p className="setting-footnote">只清这台浏览器里的状态。</p>
        </section>
      </div>
    </div>
  )
}
