import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Pane } from '@/shared/panes/pane'
import { composing } from '@/shared/ui/test-composing'
import { ProductTarget } from './product-target'

afterEach(cleanup)

function open() {
  const onPick = vi.fn()
  const onCancel = vi.fn()
  const onLeave = vi.fn()
  // The pane moves the focus on Tab, to the button after the field.
  render(
    <Pane start={() => {}}>
      <ProductTarget
        label="Move “Persil” to"
        noun="item"
        suggestionsFor={(text) =>
          ['Washing powder', 'Washing machine']
            .filter((name) => text !== '' && name.toLowerCase().includes(text))
            .map((name) => ({ name }))
        }
        onPick={onPick}
        onCancel={onCancel}
        onLeave={onLeave}
      />
      <button type="button">After</button>
    </Pane>,
  )
  return { user: userEvent.setup(), input: screen.getByRole('textbox'), onPick, onCancel, onLeave }
}

const highlighted = () => screen.getByRole('option', { selected: true }).textContent

describe('the product field while an input method composes', () => {
  it('takes no suggestion and keeps the highlight, then picks with the next Enter', async () => {
    const { user, input, onPick, onCancel } = open()
    await user.type(input, 'wash')

    composing(input, 'ArrowDown', 'Escape', 'Tab', 'Enter')
    expect(highlighted()).toBe('Washing powder')
    expect(onPick).not.toHaveBeenCalled()
    expect(onCancel).not.toHaveBeenCalled()

    await user.keyboard('{Enter}')
    expect(onPick).toHaveBeenCalledExactlyOnceWith('Washing powder')
  })

  it('keeps the keyboard on Tab, which its pane leaves alone', async () => {
    const { user, input, onLeave } = open()
    await user.type(input, 'wash')

    composing(input, 'Tab')
    expect(input.matches(':focus')).toBe(true)
    expect(onLeave).not.toHaveBeenCalled()
  })

  it('shows no refusal, and shows it with the next Enter', async () => {
    const { user, input } = open()
    await user.type(input, 'soap')

    composing(input, 'Enter')
    expect(screen.queryByRole('alert')).toBeNull()

    await user.keyboard('{Enter}')
    expect(screen.getByRole('alert').textContent).toBe('No other item “soap”.')
  })
})
