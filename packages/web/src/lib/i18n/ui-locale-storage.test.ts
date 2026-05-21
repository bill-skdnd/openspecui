import { afterEach, describe, expect, it } from 'vitest'
import { readStoredUiLocale, writeStoredUiLocale } from './ui-locale-storage'

describe('ui-locale-storage', () => {
  afterEach(() => {
    localStorage.clear()
  })

  it('reads and writes hosted-scoped ui locale', () => {
    writeStoredUiLocale('ko')
    expect(readStoredUiLocale()).toBe('ko')

    writeStoredUiLocale('en')
    expect(readStoredUiLocale()).toBeNull()
  })
})
