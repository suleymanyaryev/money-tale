import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useThemeError } from '../stores/theme-error'
import { saveTheme } from './save-theme'

// The settings table needs the real database, which cannot start under test.
const saveSetting = vi.hoisted(() => vi.fn<(key: string, value: string) => Promise<void>>())

vi.mock('@/db/settings', () => ({ saveSetting }))

beforeEach(() => {
  saveSetting.mockReset().mockResolvedValue()
  delete document.documentElement.dataset.theme
  localStorage.clear()
  useThemeError.setState({ failed: false })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

const shown = () => document.documentElement.dataset.theme

describe('saveTheme', () => {
  it('shows the theme at once and saves it under the theme key', async () => {
    await saveTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(saveSetting).toHaveBeenCalledExactlyOnceWith('theme', 'dark')
  })

  it('clears the error when a later choice is saved', async () => {
    saveSetting.mockRejectedValueOnce(new Error('disk full'))
    await saveTheme('dark')
    expect(useThemeError.getState().failed).toBe(true)
    await saveTheme('dark')
    expect(useThemeError.getState().failed).toBe(false)
  })

  it('keeps a newer choice on the page when an older one fails', async () => {
    const first = Promise.withResolvers<void>()
    saveSetting.mockReturnValueOnce(first.promise)
    const older = saveTheme('dark')
    await saveTheme('light')
    first.reject(new Error('disk full'))
    expect(await older).toBe(false)
    expect(shown()).toBe('light')
    expect(useThemeError.getState().failed).toBe(false)
  })
})
