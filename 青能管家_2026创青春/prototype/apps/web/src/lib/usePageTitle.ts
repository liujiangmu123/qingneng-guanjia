import { useEffect } from 'react'

const DEFAULT_TITLE = '青能管家｜宿舍用电'

export function usePageTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title}｜青能管家` : DEFAULT_TITLE
    return () => {
      document.title = DEFAULT_TITLE
    }
  }, [title])
}
