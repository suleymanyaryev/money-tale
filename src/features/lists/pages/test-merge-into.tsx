import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentType } from 'react'
import { describe, expect, it } from 'vitest'

interface ListPage {
  Page: ComponentType
  /** What the region of pane 2 is called. */
  region: string
  placeholder: string
  /** The row that Merge is pressed on, as the pattern that its button's name starts with. */
  row: string
  /** The row right above it. */
  above: string
  /** What the Name field says for `row`. */
  name: string
}

const entry = (label: string) =>
  screen.getByRole('button', { name: new RegExp(String.raw`^${label}\s*\d+$`) })

/** What "Merge into" does on the page of every list. The page's test file mocks its database. */
export function describeMergeInto({ Page, region, placeholder, row, above, name }: ListPage) {
  const pane = () => screen.getByRole('region', { name: region })
  const mergeButton = () => within(pane()).getByRole('button', { name: 'Merge' })
  const mergeField = () => within(pane()).queryByLabelText('Merge into')

  describe('"Merge into"', () => {
    it('closes on Cancel and gives the focus to Merge', async () => {
      const user = userEvent.setup()
      render(<Page />)
      await user.click(entry(row))
      await user.click(mergeButton())
      expect(mergeField()).toHaveProperty('placeholder', placeholder)
      await user.click(within(pane()).getByRole('button', { name: 'Cancel' }))

      expect(mergeField()).toBeNull()
      expect(mergeButton().matches(':focus')).toBe(true)
    })

    it('is closed when another row is chosen, and the arrows stay in the list', async () => {
      const user = userEvent.setup()
      render(<Page />)
      await user.click(entry(row))
      await user.click(mergeButton())
      await user.click(entry(above))
      expect(mergeField()).toBeNull()

      await user.keyboard('{ArrowDown}')
      expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', name)
      expect(mergeField()).toBeNull()
      expect(entry(row).matches(':focus')).toBe(true)
    })
  })
}
