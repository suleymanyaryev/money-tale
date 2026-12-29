import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Pane } from '@/shared/panes/pane'
import { composing } from '@/shared/ui/test-composing'
import { QuickLine } from './quick-line'

const stored = vi.hoisted(() => ({ enterLine: vi.fn() }))

vi.mock('../hooks/use-purchases', () => ({ usePurchases: () => [] }))
vi.mock('../utils/create-list-name', () => ({}))
vi.mock('../utils/enter-line', () => ({ enterLine: stored.enterLine }))
vi.mock('../utils/add-pane-settings', () => ({ setQuickLineText: () => Promise.resolve() }))
vi.mock('../utils/offer-rate', () => ({}))

afterEach(() => {
  cleanup()
  stored.enterLine.mockReset()
})

function open() {
  // The pane moves the focus on Tab, to the button after the quick line.
  render(
    <Pane start={() => {}}>
      <QuickLine
        categories={[{ id: 'taxi', name: 'Taxi', kind: 'expense' }]}
        wallets={[{ id: 'cash', name: 'Cash', currency: 'TMT', archived: 0 }]}
        items={[]}
        names={{ people: [], tags: [], events: [], shops: [], units: [], products: [] }}
        lastUsed={{ lastCategories: {}, lastProductCategories: {}, lastUnits: {} }}
        rates={{ main: 'TMT', entries: [] }}
        date="2026-12-18"
        walletId="cash"
        today="2026-12-18"
        initialText=""
      />
      <button type="button">After</button>
    </Pane>,
  )
  return {
    user: userEvent.setup(),
    input: screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Quick line' }),
  }
}

describe('the quick line while an input method composes', () => {
  it('takes no suggestion, and takes it with the next Enter', async () => {
    const { user, input } = open()
    await user.type(input, '/ta')
    expect(screen.getByRole('option', { selected: true }).textContent).toContain('Taxi')

    composing(input, 'ArrowDown', 'ArrowUp', 'Escape', 'Tab', 'Enter')
    expect(input.value).toBe('/ta')
    expect(screen.getByRole('option', { selected: true }).textContent).toContain('Taxi')

    await user.keyboard('{Enter}')
    expect(input.value).toBe('/Taxi ')
  })

  it('keeps the keyboard on Tab, which its pane leaves alone', async () => {
    const { user, input } = open()
    await user.type(input, '/taxi 20')

    composing(input, 'Tab')
    expect(input.matches(':focus')).toBe(true)
  })

  it('neither saves nor clears the line, and saves it with the next Enter', async () => {
    // With no reason for a refusal, the line is saved.
    stored.enterLine.mockResolvedValue(undefined)
    const { user, input } = open()
    await user.type(input, '/taxi 20')

    composing(input, 'Enter', 'Escape')
    expect(stored.enterLine).not.toHaveBeenCalled()
    expect(input.value).toBe('/taxi 20')

    await user.keyboard('{Enter}')
    await waitFor(() => expect(stored.enterLine).toHaveBeenCalledOnce())
    await waitFor(() => expect(input.value).toBe(''))
  })
})
