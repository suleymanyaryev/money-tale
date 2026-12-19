import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useApplyTheme } from '../hooks/use-theme'
import { useThemeError } from '../stores/theme-error'
import { saveTheme } from '../utils/save-theme'
import { ThemeError } from './theme-error'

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

describe('ThemeError', () => {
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
})
