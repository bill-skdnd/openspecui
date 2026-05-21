import { ko } from '@/lib/i18n/locales/ko'
import { describe, expect, it, vi } from 'vitest'
import { formatRelativeTime } from './format-time'

describe('formatRelativeTime', () => {
  it('formats minutes ago in English by default', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-05-19T12:00:00Z'))

    expect(formatRelativeTime(Date.parse('2026-05-19T11:59:00Z'))).toBe('1m ago')
    vi.useRealTimers()
  })

  it('formats hours ago in Korean', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-05-19T12:00:00Z'))

    expect(formatRelativeTime(Date.parse('2026-05-19T10:00:00Z'), ko.time)).toBe('2시간 전')
    vi.useRealTimers()
  })
})
