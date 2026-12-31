import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { ThemeSettings } from './theme-settings'

// The live query and the settings table need the real database, which cannot start under test.
const saveSetting = vi.hoisted(() => vi.fn(() => new Promise<void>(() => {})))
vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => [{ value: 'light' }] }))
vi.mock('@/db/settings', () => ({ saveSetting, settingQuery: () => ({}) }))

afterEach(cleanup)

const radio = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name })

it('shows the saved theme among the three, then the chosen one, busy while it is saved', async () => {
  const user = userEvent.setup()
  render(<ThemeSettings />)
  expect(screen.getByRole('heading', { name: 'Appearance' })).toBeTruthy()
  const group = screen.getByRole('group', { name: 'Theme' })
  expect(screen.getAllByRole('radio')).toHaveLength(3)
  expect(radio('Follow system').checked).toBe(false)
  expect(radio('Light').checked).toBe(true)
  expect(group.getAttribute('aria-busy')).toBe('false')

  await user.click(radio('Dark'))
  expect(radio('Dark').checked).toBe(true)
  expect(group.getAttribute('aria-busy')).toBe('true')
  expect(saveSetting).toHaveBeenCalledWith('theme', 'dark')
})
