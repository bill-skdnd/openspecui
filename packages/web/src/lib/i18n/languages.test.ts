import { describe, expect, it } from 'vitest'
import { getUiMessages, isUiDisplayLocale } from './languages'

describe('i18n languages', () => {
  it('resolves Korean navigation labels', () => {
    expect(getUiMessages('ko').nav.dashboard).toBe('대시보드')
    expect(getUiMessages('ko').nav.specs).toBe('스펙')
    expect(getUiMessages('ko').nav.config).toBe('OPSX 구성')
    expect(getUiMessages('ko').nav.settings).toBe('설정')
    expect(getUiMessages('ko').nav.config).not.toBe(getUiMessages('ko').nav.settings)
  })

  it('falls back to English catalog for unknown locale input at validation boundary', () => {
    expect(isUiDisplayLocale('fr')).toBe(false)
    expect(getUiMessages('en').nav.settings).toBe('Settings')
  })
})
