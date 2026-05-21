import {
  DEFAULT_UI_DISPLAY_LOCALE,
  UI_DISPLAY_LOCALES,
  UiDisplayLocaleSchema,
  type UiDisplayLocale,
} from '@openspecui/core/ui-localization'
import { en } from './locales/en'
import { ko } from './locales/ko'
import type { UiMessages } from './schema'

const catalogs: Record<UiDisplayLocale, UiMessages> = {
  en,
  ko,
}

export type { UiDisplayLocale } from '@openspecui/core/ui-localization'
export { DEFAULT_UI_DISPLAY_LOCALE, UI_DISPLAY_LOCALES, UiDisplayLocaleSchema }

export function isUiDisplayLocale(value: string): value is UiDisplayLocale {
  return UiDisplayLocaleSchema.safeParse(value).success
}

export function getUiMessages(locale: UiDisplayLocale): UiMessages {
  return catalogs[locale] ?? catalogs.en
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`))
}
