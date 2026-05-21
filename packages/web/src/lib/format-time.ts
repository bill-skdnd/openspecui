import { formatMessage } from '@/lib/i18n/languages'
import type { RelativeTimeLabels } from '@/lib/i18n/schema'
import type { UiDisplayLocale } from '@openspecui/core/ui-localization'

const EN_RELATIVE_TIME: RelativeTimeLabels = {
  justNow: 'just now',
  minutesAgo: '{count}m ago',
  hoursAgo: '{count}h ago',
  daysAgo: '{count}d ago',
  weeksAgo: '{count}w ago',
  monthsAgo: '{count}mo ago',
  yearsAgo: '{count}y ago',
}

/**
 * Format a timestamp as relative time (e.g., "2h ago", "3일 전")
 */
export function formatRelativeTime(
  timestamp: number,
  labels: RelativeTimeLabels = EN_RELATIVE_TIME
): string {
  if (!timestamp) return ''

  const now = Date.now()
  const diff = now - timestamp

  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const weeks = Math.floor(days / 7)
  const months = Math.floor(days / 30)
  const years = Math.floor(days / 365)

  if (seconds < 60) return labels.justNow
  if (minutes < 60) return formatMessage(labels.minutesAgo, { count: minutes })
  if (hours < 24) return formatMessage(labels.hoursAgo, { count: hours })
  if (days < 7) return formatMessage(labels.daysAgo, { count: days })
  if (weeks < 4) return formatMessage(labels.weeksAgo, { count: weeks })
  if (months < 12) return formatMessage(labels.monthsAgo, { count: months })
  return formatMessage(labels.yearsAgo, { count: years })
}

function resolveDateLocale(locale: UiDisplayLocale): string {
  return locale === 'ko' ? 'ko-KR' : 'en-US'
}

/**
 * Format a timestamp as absolute date (e.g., "Nov 28, 2025")
 */
export function formatDate(timestamp: number, locale: UiDisplayLocale = 'en'): string {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleDateString(resolveDateLocale(locale), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/**
 * Format a timestamp as date and time (e.g., "Nov 28, 2025 14:30")
 */
export function formatDateTime(timestamp: number, locale: UiDisplayLocale = 'en'): string {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleString(resolveDateLocale(locale), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
