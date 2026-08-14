import { useEffect } from 'react'

const DEFAULT_TITLE = '青能管家｜高校宿舍低碳生活服务平台 · 原型仿真演示'

export function usePageTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title}｜青能管家 · 原型仿真演示` : DEFAULT_TITLE
    return () => {
      document.title = DEFAULT_TITLE
    }
  }, [title])
}
