import { useCallback, useState } from 'react'
import { readStorage, writeStorage } from './storage'

type Updater<T> = T | ((current: T) => T)

export function usePersistentState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => readStorage(key, fallback))

  const set = useCallback(
    (next: Updater<T>) => {
      setValue((current) => {
        const resolved =
          typeof next === 'function' ? (next as (current: T) => T)(current) : next
        writeStorage(key, resolved)
        return resolved
      })
    },
    [key],
  )

  return [value, set] as const
}
