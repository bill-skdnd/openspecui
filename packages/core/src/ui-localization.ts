import { z } from 'zod'

export const UI_DISPLAY_LOCALES = ['en', 'ko'] as const

export const UiDisplayLocaleSchema = z.enum(UI_DISPLAY_LOCALES)

export type UiDisplayLocale = z.infer<typeof UiDisplayLocaleSchema>

export const DEFAULT_UI_DISPLAY_LOCALE: UiDisplayLocale = 'en'
