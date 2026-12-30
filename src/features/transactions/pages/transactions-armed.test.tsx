import {
  chips,
  field,
  hasFocus,
  open,
  openForm,
  prefix,
  row,
  search,
  selection,
  setUpPage,
  shownDetails,
  stored,
  tearDownPage,
} from './search-page-setup'
import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { prefixCommands, useCommandStore } from '@/shared/commands/commands'
import { prefixKey, shortcutLabel } from '@/shared/commands/shortcut'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { pick } from '@/shared/ui/test-pick'
import { useList } from '../stores/list'

beforeEach(() => {
  setUpPage()
  useCommandStore.setState({ armed: false, paletteOpen: false })
  stored.rows = [
    row('a', '2026-12-18', 'ride a'),
    row('b', '2026-12-17', 'ride b'),
    row('c', '2026-12-16', 'ride c'),
  ]
  stored.deleteMany.mockResolvedValue({ transactions: [], transfers: [] })
})
afterEach(tearDownPage)

/** The keys that work now, of the active pane or of the whole page, as "H Quick line: show or hide the examples". */
function worksIn(part: 'pane' | 'page') {
  return prefixCommands(useCommandStore.getState().groups, '/', usePaneStore.getState().activeName)
    .filter(({ panes, group }) => group !== 'Navigation' && Boolean(panes) === (part === 'pane'))
    .map(({ title, shortcut }) => `${shortcutLabel(prefixKey(shortcut!)!)} ${title}`)
}

const examplesKey = 'H Quick line: show or hide the examples'

const examples = () => screen.getByRole('button', { name: 'Examples' })

/** The key on a button, which stands in its text and is no part of its name. */
const pillOn = (name: string) =>
  screen.getByRole('button', { name }).textContent.trim().slice(name.length).trim()

const quickLine = () => screen.getByRole('textbox', { name: 'Quick line' })

describe('the examples of the quick line', () => {
  it('have their key only while the keyboard is in the quick line', async () => {
    const { user } = await open()

    await user.keyboard(`${prefix}1`)
    await user.keyboard(prefix)
    expect(pillOn('Examples')).toBe('')
    expect(worksIn('pane')).not.toContain(examplesKey)
    await user.keyboard('h')
    expect(examples().getAttribute('aria-expanded')).toBe('false')
    expect(useCommandStore.getState().armed).toBe(false)

    await user.keyboard(`${prefix}3`)
    await user.keyboard(prefix)
    expect(pillOn('Examples')).toBe('H')
    expect(worksIn('pane')).toContain(examplesKey)
    await user.keyboard('h')
    expect(examples().getAttribute('aria-expanded')).toBe('true')
  })

  it('have no key with the keyboard in the add grid', async () => {
    const { user } = await open()

    await user.keyboard(`${prefix}2`)
    await user.keyboard(prefix)
    expect(pillOn('Examples')).toBe('')
    expect(worksIn('pane')).not.toContain(examplesKey)
    await user.keyboard('h')
    expect(examples().getAttribute('aria-expanded')).toBe('false')
  })

  it('have no key while the details cover the add pane, from the list or from the details', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    await user.keyboard('{Enter}')
    await waitFor(() => expect(shownDetails()).toBeTruthy())

    for (const pane of ['1', '2']) {
      await user.keyboard(`${prefix}${pane}`)
      await user.keyboard(prefix)
      expect([...worksIn('pane'), ...worksIn('page')]).not.toContain(examplesKey)
      expect(pillOn('Examples')).toBe('')
      await user.keyboard('h')
      expect(examples().getAttribute('aria-expanded')).toBe('false')
    }
  })
})

describe('the keys of the panes', () => {
  it('leave the keys of the whole page working in the list', async () => {
    const { user } = await open()

    await user.keyboard(`${prefix}1`)
    await user.keyboard(prefix)

    expect(worksIn('page')).toEqual([
      '/ Search transactions',
      '\\ Advanced search',
      'Q Transactions to finish',
      'N Add transactions',
      'R Receipt: start',
      'F Scan a receipt',
      'V List: choose the wallet',
      '[ List: previous month',
      '] List: next month',
      'A List: select all',
    ])
  })

  it('act on a selection from the list and from the selection pane', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    await user.keyboard('x{ArrowDown}x')

    for (const pane of ['1', '2']) {
      await user.keyboard(`${prefix}${pane}`)
      await user.keyboard(prefix)
      expect(worksIn('pane')).toEqual(
        expect.arrayContaining([
          'E Selected transactions: change',
          'X Selected transactions: delete',
          'Z Selected transactions: clear the selection',
        ]),
      )
      await user.keyboard('{Escape}')
    }

    await user.keyboard(`${prefix}1${prefix}x`)
    expect(stored.deleteMany).toHaveBeenCalledWith(['a', 'b'])
  })

  it('show "empty the field" only while the selection pane is active', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    await user.keyboard('x')
    await user.keyboard(`${prefix}e`)
    await pick(user, within(selection()).getByRole('combobox', { name: 'Field' }), 'Note')
    const emptyKey = 'H Selected transactions: empty the field'

    await user.keyboard(`${prefix}1`)
    await user.keyboard(prefix)
    expect(worksIn('pane')).not.toContain(emptyKey)
    expect(pillOn('Empty the note')).toBe('')
    await user.keyboard('h')
    expect(stored.changeMany).not.toHaveBeenCalled()

    await user.keyboard(`${prefix}2`)
    await user.keyboard(prefix)
    expect(worksIn('pane')).toContain(emptyKey)
    expect(pillOn('Empty the note')).toBe('H')
  })

  it('show "clear all" only while the search form is active', async () => {
    const { user } = await openForm()
    await user.type(field('Text'), 'ride')
    const clearKey = 'Z Advanced search: clear all'

    await user.keyboard(prefix)
    expect(worksIn('pane')).toContain(clearKey)
    expect(pillOn('Clear all')).toBe('Z')
    await user.keyboard('{Escape}')

    await user.keyboard(`${prefix}1`)
    await user.keyboard(prefix)
    expect(worksIn('pane')).not.toContain(clearKey)
    expect(pillOn('Clear all')).toBe('')
    const before = chips().length
    await user.keyboard('z')
    expect(before).toBeGreaterThan(0)
    expect(chips()).toHaveLength(before)
  })

  it('show the export of the matches in the list and not in the quick line', async () => {
    const { user } = await search('ride{Enter}')
    const exportKey = 'Y Export the matches as CSV'

    await user.keyboard(prefix)
    expect(worksIn('pane')).toContain(exportKey)
    expect(pillOn('CSV')).toBe('Y')
    await user.keyboard('{Escape}')

    await user.keyboard(`${prefix}3`)
    await user.keyboard(prefix)
    expect(worksIn('pane')).not.toContain(exportKey)
    expect(pillOn('CSV')).toBe('')
  })

  it.each(['1', '2'])('delete the current transaction with x from pane %s', async (pane) => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    await user.keyboard('{Enter}')
    await waitFor(() => expect(shownDetails()).toBeTruthy())

    await user.keyboard(`${prefix}${pane}${prefix}x`)

    expect(stored.deleteMany).toHaveBeenCalledWith(['a'])
  })

  it('do not delete the current row of the list from the quick line', async () => {
    const { user } = await open()

    await user.keyboard(`${prefix}1${prefix}3${prefix}x`)

    expect(hasFocus(quickLine())).toBe(true)
    expect(stored.deleteMany).not.toHaveBeenCalled()
  })
})

const offered = (title: string) => screen.queryByRole('option', { name: new RegExp(title) })

const openPalette = (user: Awaited<ReturnType<typeof open>>['user']) =>
  user.keyboard('{Control>}k{/Control}')

describe('the palette, which the panes do not narrow', () => {
  it('lists the export of the matches when opened from the quick line', async () => {
    const { user } = await search('ride{Enter}')
    await user.keyboard(`${prefix}3`)
    expect(hasFocus(quickLine())).toBe(true)

    await openPalette(user)

    expect(offered('Export the matches as CSV')).toBeTruthy()
  })

  it('does not delete the chosen transaction that the search form covers', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    await user.keyboard('{Enter}')
    await waitFor(() => expect(shownDetails()).toBeTruthy())
    await user.keyboard(`${prefix}\\`)
    await waitFor(() => expect(hasFocus(field('Text'))).toBe(true))
    expect(useList.getState().chosen).toBe('a')

    await openPalette(user)

    expect(offered('Advanced search(?!:)')).toBeTruthy()
    expect(offered('Transaction: delete')).toBeNull()
  })

  it('does not delete the selection that the search form covers', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    await user.keyboard('x')
    await user.keyboard(`${prefix}\\`)
    await waitFor(() => expect(hasFocus(field('Text'))).toBe(true))

    await openPalette(user)

    expect(offered('Selected transactions: change')).toBeTruthy()
    expect(offered('Selected transactions: delete')).toBeNull()
  })
})
