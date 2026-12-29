import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { checkEntryForm, checkUnitForm } from '../logic/entry-form'
import { EntryPane } from './entry-pane'

const year = new Date().getFullYear()

const meta = preview.meta({
  component: EntryPane,
  args: {
    entry: { id: 'wife', name: 'Wife', uses: 3, inHeader: 0 },
    entries: [
      { id: 'wife', name: 'Wife', uses: 3, inHeader: 0 },
      { id: 'son', name: 'My son', uses: 1, inHeader: 0 },
    ],
    noun: 'person',
    latest: [
      { id: 't1', date: `${year}-03-05`, amount: -2000, currency: 'TMT', label: 'Chocolate' },
    ],
    check: checkEntryForm,
    onSave: fn(async () => {}),
    onMerge: fn(),
    onDelete: fn(),
  },
  parameters: { layout: 'padded' },
})

export const Person = meta.story()

export const Unused = meta.story({
  args: { entry: { id: 'wife', name: 'Wife', uses: 0, inHeader: 0 }, latest: [] },
})

export const LatestNotReadYet = meta.story({ args: { latest: undefined } })

export const OnlyInTheHeaderOfAReceipt = meta.story({
  args: { entry: { id: 'wife', name: 'Wife', uses: 0, inHeader: 1 }, latest: [] },
})

const event = (startDate: string | null, endDate: string | null) => ({
  entry: { id: 'ram', name: 'Ramadan', uses: 2, inHeader: 0, startDate, endDate },
  noun: 'event',
})

export const EventWithNoDates = meta.story({ args: event(null, null) })

export const EventWithAStartOnly = meta.story({ args: event(`${year}-02-18`, null) })

export const EventWithAnEndOnly = meta.story({ args: event(null, `${year}-03-19`) })

export const EventWithBothDates = meta.story({ args: event(`${year}-02-18`, `${year}-03-19`) })

export const EventWithTheEndBeforeTheStart = meta.story({
  args: event(`${year}-02-18`, null),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText('End'), `${year}-01-01`)
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expect(await canvas.findByText('The end cannot be before the start.')).toBeVisible()
    await expect(args.onSave).not.toHaveBeenCalled()
  },
})

export const CountedUnit = meta.story({
  args: {
    entry: { id: 'pak', name: 'pak', uses: 2, builtIn: 0 },
    entries: [
      { id: 'pak', name: 'pak', uses: 2, builtIn: 0 },
      { id: 'pack', name: 'pack', uses: 5, builtIn: 0 },
    ],
    noun: 'unit',
    check: checkUnitForm,
  },
})

export const CountedUnitWithANameOfTwoWords = CountedUnit.extend({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText('Name'), ' two')
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expect(await canvas.findByText(/must be one word/)).toBeVisible()
    await expect(args.onSave).not.toHaveBeenCalled()
  },
})
