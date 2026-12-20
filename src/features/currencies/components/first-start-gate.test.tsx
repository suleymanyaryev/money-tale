import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FirstStartGate } from './first-start-gate'

// The live query and the data settings table need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({ rows: undefined as { value: string }[] | undefined }))
const setMainCurrency = vi.hoisted(() => vi.fn<(code: string) => Promise<void>>())

vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => stored.rows }))
vi.mock('@/db/data-settings', () => ({ setMainCurrency, mainCurrencyQuery: {} }))

beforeEach(() => {
  stored.rows = []
  setMainCurrency.mockReset().mockResolvedValue()
  started.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const started = vi.fn()
const renderGate = () =>
  render(
    <FirstStartGate onStarted={started}>
      <p>The app</p>
    </FirstStartGate>,
  )

describe('FirstStartGate', () => {
  it('shows nothing until the database has answered, so a normal start does not flash', () => {
    stored.rows = undefined
    const { container } = renderGate()
    expect(container.textContent).toBe('')
  })

  it('shows the app when a main currency is chosen', () => {
    stored.rows = [{ value: 'USD' }]
    renderGate()
    expect(screen.getByText('The app')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Choose your main currency' })).toBeNull()
  })

  it('asks for the main currency instead of the app when none is chosen', () => {
    renderGate()
    expect(screen.getByRole('heading', { name: 'Choose your main currency' })).toBeTruthy()
    expect(screen.queryByText('The app')).toBeNull()
  })

  it('treats a saved value that is not a known currency as no choice', () => {
    stored.rows = [{ value: 'XYZ' }]
    renderGate()
    expect(screen.getByRole('heading', { name: 'Choose your main currency' })).toBeTruthy()
  })

  it('lists the seven currencies with their names, TMT chosen and focused', () => {
    renderGate()
    expect(screen.getAllByRole('radio')).toHaveLength(7)
    expect(screen.getByText('Turkmen manat')).toBeTruthy()
    const tmt = screen.getByRole('radio', { name: /^TMT/ })
    expect((tmt as HTMLInputElement).checked).toBe(true)
    expect(tmt.matches(':focus')).toBe(true)
  })

  it('says the main currency is locked after the first transaction', () => {
    renderGate()
    expect(screen.getByText(/locked after your first transaction/)).toBeTruthy()
  })

  it('saves TMT when nothing else is chosen', async () => {
    renderGate()
    fireEvent.click(screen.getByRole('button', { name: 'Continue with TMT' }))
    await waitFor(() => expect(setMainCurrency).toHaveBeenCalledWith('TMT'))
  })

  it('saves the currency that was chosen, and names it on the button', async () => {
    renderGate()
    fireEvent.click(screen.getByRole('radio', { name: /^EUR/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue with EUR' }))
    await waitFor(() => expect(setMainCurrency).toHaveBeenCalledWith('EUR'))
  })

  it('tells the app the question was answered, once the choice is saved', async () => {
    renderGate()
    fireEvent.click(screen.getByRole('button', { name: 'Continue with TMT' }))
    await waitFor(() => expect(started).toHaveBeenCalledTimes(1))
    expect(setMainCurrency).toHaveBeenCalledTimes(1)
  })

  it('does not say so when saving fails', async () => {
    setMainCurrency.mockRejectedValueOnce(new Error('disk full'))
    renderGate()
    fireEvent.click(screen.getByRole('button', { name: 'Continue with TMT' }))
    await screen.findByRole('alert')
    expect(started).not.toHaveBeenCalled()
  })

  it('says saving failed, keeps the choice, and lets the user try again', async () => {
    setMainCurrency.mockRejectedValueOnce(new Error('disk full'))
    renderGate()
    fireEvent.click(screen.getByRole('radio', { name: /^GBP/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue with GBP' }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('could not be saved')

    fireEvent.click(screen.getByRole('button', { name: 'Continue with GBP' }))
    await waitFor(() => expect(setMainCurrency).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  })
})
