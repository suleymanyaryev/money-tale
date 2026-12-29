import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { TextInput } from './text-input'

afterEach(cleanup)

it('takes the props of an input', async () => {
  const onChange = vi.fn()
  render(<TextInput type="search" aria-label="Search icons" onChange={onChange} />)
  const input = screen.getByRole('searchbox', { name: 'Search icons' })
  await userEvent.type(input, 'bus')
  expect(input).toHaveProperty('value', 'bus')
  expect(onChange).toHaveBeenCalled()
})

it('keeps its own look when the caller adds classes', () => {
  render(<TextInput aria-label="Counted" className="w-full text-right" />)
  const input = screen.getByRole('textbox', { name: 'Counted' })
  expect(input.classList).toContain('text-right')
  expect(input.classList).toContain('rounded-ui')
})
