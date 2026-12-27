import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setTabProfile, tabProfile } from '@/shared/profile/tab-profile'
import { ProfileSettings } from './profile-settings'

const assign = vi.fn<(address: string) => void>()
const named = (name: string) =>
  localStorage.setItem(
    'profiles',
    JSON.stringify({ profiles: [{ id: 'real', name, file: 'real.db' }] }),
  )

beforeEach(() => {
  assign.mockReset()
  setTabProfile({ id: 'real', file: 'real.db' })
  named('Real')
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  document.body.hidden = false
  vi.unstubAllGlobals()
})

it('shows the name of the open profile, also once another tab has renamed it', () => {
  render(<ProfileSettings />)
  expect(screen.getByText('Real')).toBeTruthy()

  act(() => {
    named('Home')
    dispatchEvent(new Event('storage'))
  })

  expect(screen.getByText('Home')).toBeTruthy()
  expect(screen.queryByText('Real')).toBeNull()
})

it('exits the profile with its button, and asks nothing', async () => {
  vi.stubGlobal('location', { assign })
  render(<ProfileSettings />)

  await userEvent.click(screen.getByRole('button', { name: 'Exit' }))

  await vi.waitFor(() => expect(assign).toHaveBeenCalledExactlyOnceWith('/'))
  expect(tabProfile()).toBeUndefined()
  expect(screen.queryByRole('dialog')).toBeNull()
})
