import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react'
import { useAppState } from './app-state'
import { ToastContext, type ToastInput, type ToastItem } from './toast'

const TOAST_DURATION_MS = 4200
const MAX_VISIBLE_TOASTS = 3

function ToastCard({
  toast,
  reducedMotion,
  onDismiss,
}: {
  toast: ToastItem
  reducedMotion: boolean
  onDismiss: (id: number) => void
}) {
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const timer = window.setTimeout(() => onDismiss(toast.id), TOAST_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [paused, toast.id, onDismiss])

  const Icon =
    toast.tone === 'warn' ? CircleAlert : toast.tone === 'info' ? Info : CheckCircle2

  return (
    <motion.div
      className={`toast toast--${toast.tone}`}
      role="status"
      layout={!reducedMotion}
      initial={reducedMotion ? false : { opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, transition: { duration: reducedMotion ? 0 : 0.16 } }}
      transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <span className="toast__icon" aria-hidden="true">
        <Icon size={17} />
      </span>
      <div className="toast__content">
        <strong>{toast.title}</strong>
        {toast.description && <span>{toast.description}</span>}
      </div>
      <button
        type="button"
        className="toast__close"
        aria-label="关闭提示"
        onClick={() => onDismiss(toast.id)}
      >
        <X size={14} aria-hidden="true" />
      </button>
    </motion.div>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const { reducedMotion } = useAppState()
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const counter = useRef(0)

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback((input: ToastInput) => {
    counter.current += 1
    const item: ToastItem = {
      id: counter.current,
      title: input.title,
      description: input.description,
      tone: input.tone ?? 'success',
    }
    setToasts((current) => [...current.slice(-(MAX_VISIBLE_TOASTS - 1)), item])
  }, [])

  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-label="操作反馈">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <ToastCard
              key={toast.id}
              toast={toast}
              reducedMotion={reducedMotion}
              onDismiss={dismissToast}
            />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
