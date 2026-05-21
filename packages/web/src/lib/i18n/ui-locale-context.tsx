import { isStaticMode } from '@/lib/static-mode'
import { queryClient, trpc, trpcClient } from '@/lib/trpc'
import type { UiDisplayLocale } from '@openspecui/core/ui-localization'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { DEFAULT_UI_DISPLAY_LOCALE, getUiMessages } from './languages'
import type { UiMessages } from './schema'
import { readStoredUiLocale, writeStoredUiLocale } from './ui-locale-storage'

interface UiLocaleContextValue {
  locale: UiDisplayLocale
  messages: UiMessages
  setLocale: (locale: UiDisplayLocale) => Promise<void>
  isSaving: boolean
}

const UiLocaleContext = createContext<UiLocaleContextValue | null>(null)

function resolveInitialLocale(): UiDisplayLocale {
  return readStoredUiLocale() ?? DEFAULT_UI_DISPLAY_LOCALE
}

export function UiLocaleProvider({ children }: { children: ReactNode }) {
  const staticMode = isStaticMode()
  const [locale, setLocaleState] = useState<UiDisplayLocale>(() => resolveInitialLocale())

  const { data: globalSettings } = useQuery({
    ...trpc.globalSettings.get.queryOptions(),
    enabled: !staticMode,
  })

  const saveLocaleMutation = useMutation({
    mutationFn: (nextLocale: UiDisplayLocale) =>
      trpcClient.globalSettings.update.mutate({ uiLocale: nextLocale }),
    onSuccess: async () => {
      await queryClient.invalidateQueries(trpc.globalSettings.get.queryFilter())
    },
  })

  useEffect(() => {
    if (staticMode) return
    if (globalSettings?.uiLocale) {
      setLocaleState(globalSettings.uiLocale)
      writeStoredUiLocale(globalSettings.uiLocale)
    }
  }, [globalSettings?.uiLocale, staticMode])

  useEffect(() => {
    document.documentElement.lang = locale === 'ko' ? 'ko' : 'en'
  }, [locale])

  const setLocale = useCallback(
    async (nextLocale: UiDisplayLocale) => {
      setLocaleState(nextLocale)
      writeStoredUiLocale(nextLocale)
      if (!staticMode) {
        await saveLocaleMutation.mutateAsync(nextLocale)
      }
    },
    [saveLocaleMutation, staticMode]
  )

  const value = useMemo<UiLocaleContextValue>(
    () => ({
      locale,
      messages: getUiMessages(locale),
      setLocale,
      isSaving: saveLocaleMutation.isPending,
    }),
    [locale, saveLocaleMutation.isPending, setLocale]
  )

  return <UiLocaleContext.Provider value={value}>{children}</UiLocaleContext.Provider>
}

const defaultUiLocaleContextValue: UiLocaleContextValue = {
  locale: DEFAULT_UI_DISPLAY_LOCALE,
  messages: getUiMessages(DEFAULT_UI_DISPLAY_LOCALE),
  setLocale: async () => {},
  isSaving: false,
}

export function useUiLocale(): UiLocaleContextValue {
  const context = useContext(UiLocaleContext)
  return context ?? defaultUiLocaleContextValue
}

export function useUiMessages(): UiMessages {
  return useUiLocale().messages
}
