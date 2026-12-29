import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { usePwa } from '../stores/pwa'
import { useStorage } from '../stores/storage'
import { PwaSettings } from './pwa-settings'

beforeEach(() => {
  useStorage.setState({ persisted: undefined })
  usePwa.setState({ offlineReady: false })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const row = (name: string) => screen.getByText(name).nextElementSibling?.textContent

it('leaves what is not known yet empty or checking', () => {
  render(<PwaSettings createdAt={undefined} />)
  expect(row('Stored on this device since')).toBe('')
  expect(row('Protected from automatic clearing')).toBe('Checking…')
  expect(row('Works offline')).toBe('Not yet')
})

it('says since when the data is stored, that it is protected and that the app works offline', () => {
  useStorage.setState({ persisted: true })
  usePwa.setState({ offlineReady: true })
  render(<PwaSettings createdAt="2026-03-04T10:11:00" />)
  expect(row('Stored on this device since')).toBe('4 March 2026 at 10:11')
  expect(row('Protected from automatic clearing')).toBe('Yes')
  expect(row('Works offline')).toBe('Yes')
  expect(screen.queryByText(/Browsers usually agree/)).toBeNull()
})

it('asks the browser again when it may clear the data', async () => {
  const user = userEvent.setup()
  useStorage.setState({ persisted: false })
  render(<PwaSettings createdAt={undefined} />)
  expect(row('Protected from automatic clearing')).toContain('No, the browser may clear it')
  expect(screen.getByText(/Browsers usually agree/)).toBeTruthy()
  vi.stubGlobal('navigator', {
    storage: { persisted: () => Promise.resolve(false), persist: () => Promise.resolve(true) },
  })

  await user.click(screen.getByRole('button', { name: /Ask again/ }))
  expect(await screen.findByText('Yes')).toBeTruthy()
})
