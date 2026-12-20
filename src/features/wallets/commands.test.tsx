import { render, renderHook, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { useWalletCommands } from './commands'
import { useChosenWallet } from './stores/chosen-wallet'

const navigate = vi.hoisted(() => vi.fn())
const moveWallet = vi.hoisted(() => vi.fn<(id: string, direction: string) => Promise<void>>())
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))
vi.mock('@/db/wallets', () => ({ moveWallet }))

beforeEach(() => {
  navigate.mockReset()
  moveWallet.mockReset().mockResolvedValue()
  useChosenWallet.setState({ chosen: undefined })
})

it('offers New wallet on the n key, which opens the empty form on the Wallets page', () => {
  renderHook(() => useWalletCommands())
  const command = allCommands(useCommandStore.getState().groups).find(
    ({ title }) => title === 'New wallet',
  )
  expect(command?.shortcut).toBe('n')

  command?.run()
  expect(useChosenWallet.getState().chosen).toBe('new')
  expect(navigate).toHaveBeenCalledWith({ to: '/wallets' })
})

const find = (title: string) => {
  renderHook(() => useWalletCommands())
  return allCommands(useCommandStore.getState().groups).find((command) => command.title === title)
}

describe('moving the chosen wallet', () => {
  it('moves it up on Alt + Up and down on Alt + Down', () => {
    useChosenWallet.setState({ chosen: 'a' })
    const up = find('Move wallet up')
    const down = find('Move wallet down')
    expect([up?.shortcut, down?.shortcut]).toEqual(['alt+arrowup', 'alt+arrowdown'])

    up?.run()
    down?.run()
    expect(moveWallet.mock.calls).toEqual([
      ['a', 'up'],
      ['a', 'down'],
    ])
  })

  it('keeps the wallet chosen and focuses it in the list afterwards', async () => {
    render(<button id="wallet-a">Cash</button>)
    useChosenWallet.setState({ chosen: 'a' })
    find('Move wallet up')?.run()
    await vi.waitFor(() => expect(screen.getByRole('button').matches(':focus')).toBe(true))
    expect(useChosenWallet.getState().chosen).toBe('a')
  })

  it.each([undefined, 'new'])('does nothing while the chosen wallet is %s', (chosen) => {
    useChosenWallet.setState({ chosen })
    find('Move wallet up')?.run()
    expect(moveWallet).not.toHaveBeenCalled()
  })
})
