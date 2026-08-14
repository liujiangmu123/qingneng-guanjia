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
import { STORAGE_PREFIX, getRoleInfo } from '../lib/constants'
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
      title: '演示数据已清除',
      description: '身份、任务、复核与通知状态均已重置',
      tone: 'info',
    })
    navigate('/welcome', { replace: true })
  }

  return (
    <div className="dashboard-page settings-page page">
      <section className="dashboard-intro shell">
        <div>
          <p className="eyebrow eyebrow--compact">
            <span>设置 · SETTINGS</span>
            <i />
          </p>
          <h1>把演示调到你喜欢的样子。</h1>
          <p>全部选项仅保存在本机浏览器（localStorage，键前缀 {STORAGE_PREFIX}）</p>
        </div>
      </section>

      <div className="shell settings-grid">
        <section className="panel settings-panel" aria-labelledby="identity-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">IDENTITY / 演示身份</span>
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
            <p className="settings-empty-hint">尚未选择演示身份。</p>
          )}
          <Link className="button button--secondary button--small" to="/welcome">
            <ArrowRightLeft size={15} aria-hidden="true" />
            切换演示身份
          </Link>
        </section>

        <section className="panel settings-panel" aria-labelledby="notify-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">NOTIFICATIONS / 提醒偏好</span>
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
              <span className="panel-kicker">PROFILE / 个性化</span>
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
            昵称仅用于本机演示的问候与匿名展示，符合「默认匿名」隐私原则。
          </p>
        </section>

        <section className="panel settings-panel" aria-labelledby="motion-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">MOTION / 动效</span>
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
              <span className="panel-kicker">DATA / 演示数据</span>
              <h2 id="data-heading">清除演示数据</h2>
            </div>
            <Database size={20} aria-hidden="true" />
          </div>
          <p className="settings-data-copy">
            以下状态保存在本机浏览器中：演示身份、当前场景、任务完成、事件复核、
            通知已读与设置项。清除后将回到演示进入页，方便重新开始一场干净的演示。
          </p>
          <button
            type="button"
            className={`button button--coral ${armedReset ? 'is-armed' : ''}`}
            aria-live="polite"
            onClick={handleReset}
          >
            <Trash2 size={16} aria-hidden="true" />
            {armedReset ? '再次点击，确认清除' : '清除演示数据'}
          </button>
          <p className="setting-footnote">
            此操作只影响本机浏览器的演示状态，不涉及任何真实数据。
          </p>
        </section>
      </div>
    </div>
  )
}
