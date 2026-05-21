import { formatRelativeTime } from '@/lib/format-time'
import { useCallback } from 'react'
import { useUiLocale } from './ui-locale-context'

export function useFormatRelativeTime() {
  const { messages } = useUiLocale()

  return useCallback(
    (timestamp: number) => formatRelativeTime(timestamp, messages.time),
    [messages.time]
  )
}

export function useDateLocale() {
  return useUiLocale().locale
}
