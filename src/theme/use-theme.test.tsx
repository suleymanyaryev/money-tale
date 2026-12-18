import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeError } from './theme-error'
import { saveTheme, useApplyTheme, useTheme, useThemeChoice, useThemeError } from './use-theme'

// The live query and the settings table need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({ rows: undefined as { value: string }[] | undefined }))
const saveSetting = vi.hoisted(() => vi.fn<(key: string, value: string) => Promise<void>>())

vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => stored.rows }))
vi.mock('@/db/settings', () => ({ saveSetting, settingQuery: () => ({}) }))

beforeEach(() => {
  stored.rows = undefined
  saveSetting.mockReset().mockResolvedValue()
  delete document.documentElement.dataset.theme
  localStorage.clear()
  useThemeError.setState({ failed: false })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const shown = () => document.documentElement.dataset.theme

describe('useTheme', () => {
  it('is undefined until the database has answered', () => {
    expect(renderHook(() => useTheme()).result.current).toBeUndefined()
  })

  it('follows the system when nothing is saved', () => {
    stored.rows = []
    expect(renderHook(() => useTheme()).result.current).toBe('system')
  })

  it.each(['light', 'dark', 'system'] as const)('returns the saved %s theme', (theme) => {
    stored.rows = [{ value: theme }]
    expect(renderHook(() => useTheme()).result.current).toBe(theme)
  })

  it('falls back to the system for a value no version of the app wrote', () => {
    stored.rows = [{ value: 'sepia' }]
    expect(renderHook(() => useTheme()).result.current).toBe('system')
  })
})

describe('useApplyTheme', () => {
  it('shows the saved theme on the page', () => {
    stored.rows = [{ value: 'dark' }]
    renderHook(() => useApplyTheme())
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('leaves the page alone until the saved theme is known', () => {
    document.documentElement.dataset.theme = 'light'
    renderHook(() => useApplyTheme())
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('follows a change made elsewhere, such as in another tab', () => {
    stored.rows = [{ value: 'dark' }]
    const { rerender } = renderHook(() => useApplyTheme())
    stored.rows = [{ value: 'light' }]
    rerender()
    expect(document.documentElement.dataset.theme).toBe('light')
  })
})

describe('saveTheme', () => {
  it('shows the theme at once and saves it under the theme key', async () => {
    await saveTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(saveSetting).toHaveBeenCalledExactlyOnceWith('theme', 'dark')
  })

  it('goes back to the saved theme and says so when saving fails', async () => {
    stored.rows = [{ value: 'light' }]
    renderHook(() => useApplyTheme())
    render(<ThemeError />)
    expect(screen.queryByRole('alert')).toBeNull()

    saveSetting.mockRejectedValue(new Error('disk full'))
    await act(async () => expect(await saveTheme('dark')).toBe(false))
    expect(shown()).toBe('light')
    expect(screen.getByRole('alert').textContent).toContain('could not be saved')

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('alert')).toBeNull()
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

describe('useThemeChoice', () => {
  it('selects the choice at once, before it is saved', () => {
    stored.rows = [{ value: 'light' }]
    saveSetting.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => useThemeChoice())
    act(() => void result.current.choose('dark'))
    expect(result.current).toMatchObject({ theme: 'dark', saving: true })
  })

  it('selects the saved theme again when saving fails', async () => {
    stored.rows = [{ value: 'light' }]
    saveSetting.mockRejectedValue(new Error('disk full'))
    const { result } = renderHook(() => useThemeChoice())
    await act(() => result.current.choose('dark'))
    expect(result.current).toMatchObject({ theme: 'light', saving: false })
  })
})
