import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useUndoStore } from '@/shared/undo/undo-store'
import { saveTheme, setSavedTheme } from './save-theme'

// The settings table needs the real database, which cannot start under test.
const saveSetting = vi.hoisted(() => vi.fn<(key: string, value: string) => Promise<void>>())

vi.mock('@/db/settings', () => ({ saveSetting }))

beforeEach(() => {
  saveSetting.mockReset().mockResolvedValue()
  delete document.documentElement.dataset.theme
  localStorage.clear()
  useUndoStore.setState({ message: undefined })
  setSavedTheme('system')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

const shown = () => document.documentElement.dataset.theme
const message = () => useUndoStore.getState().message?.text

describe('saveTheme', () => {
  it('shows the theme at once and saves it under the theme key', async () => {
    await saveTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(saveSetting).toHaveBeenCalledExactlyOnceWith('theme', 'dark')
  })

  it('goes back to the saved theme and says so when saving fails', async () => {
    setSavedTheme('light')
    saveSetting.mockRejectedValue(new Error('disk full'))
    expect(await saveTheme('dark')).toBe(false)
    expect(shown()).toBe('light')
    expect(message()).toBe('Could not save the theme.')
  })

  it('says nothing when the theme is saved', async () => {
    expect(await saveTheme('dark')).toBe(true)
    expect(message()).toBeUndefined()
  })

  it('keeps a newer choice on the page when an older one fails', async () => {
    const first = Promise.withResolvers<void>()
    saveSetting.mockReturnValueOnce(first.promise)
    const older = saveTheme('dark')
    await saveTheme('light')
    first.reject(new Error('disk full'))
    expect(await older).toBe(false)
    expect(shown()).toBe('light')
  })
})
