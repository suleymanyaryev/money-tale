import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useApplyTheme, useTheme, useThemeChoice } from './use-theme'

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
  useUndoStore.setState({ message: undefined })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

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

describe('useThemeChoice', () => {
  it('selects the choice at once, before it is saved', () => {
    stored.rows = [{ value: 'light' }]
    saveSetting.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => useThemeChoice())
    act(() => void result.current.choose('dark'))
    expect(result.current).toMatchObject({ theme: 'dark', saving: true })
  })

  it('selects the saved theme again when saving fails, and says so', async () => {
    stored.rows = [{ value: 'light' }]
    saveSetting.mockRejectedValue(new Error('disk full'))
    const { result } = renderHook(() => useThemeChoice())
    await act(() => result.current.choose('dark'))
    expect(result.current).toMatchObject({ theme: 'light', saving: false })
    expect(useUndoStore.getState().message?.text).toBe('Could not save the theme.')
  })
})
