import { createContext, useContext } from 'react'

export type ToastTone = 'success' | 'info' | 'warn'

export type ToastInput = {
  title: string
  description?: string
  tone?: ToastTone
}

export type ToastItem = {
  id: number
  title: string
  description?: string
  tone: ToastTone
}

export type ToastContextValue = {
  showToast: (toast: ToastInput) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast 必须在 ToastProvider 内使用')
  return context
}
