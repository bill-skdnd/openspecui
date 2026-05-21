import { getHostedScopedStorageKey } from '@/lib/hosted-session'
import type { UiDisplayLocale } from '@openspecui/core/ui-localization'
import { DEFAULT_UI_DISPLAY_LOCALE, isUiDisplayLocale } from './languages'

const UI_LOCALE_STORAGE_KEY = 'openspecui:ui-locale'

function getStorageKey(): string {
  if (typeof window === 'undefined') return UI_LOCALE_STORAGE_KEY
  return getHostedScopedStorageKey(UI_LOCALE_STORAGE_KEY, window.location)
}

export function readStoredUiLocale(): UiDisplayLocale | null {
  if (typeof window === 'undefined') return null

  try {
    const value = localStorage.getItem(getStorageKey())?.trim()
    return value && isUiDisplayLocale(value) ? value : null
  } catch {
    return null
  }
}

export function writeStoredUiLocale(locale: UiDisplayLocale): void {
  if (typeof window === 'undefined') return

  try {
    if (locale === DEFAULT_UI_DISPLAY_LOCALE) {
      localStorage.removeItem(getStorageKey())
      return
    }
    localStorage.setItem(getStorageKey(), locale)
  } catch {
    // ignore persistence failures; locale remains active for this session
  }
}
