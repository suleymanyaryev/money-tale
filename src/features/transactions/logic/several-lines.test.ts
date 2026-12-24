import { describe, expect, it, vi } from 'vitest'
import type { TransactionLine } from './read-ordinary-line'
import type { TransferLine } from './read-transfer'
import { enterLines, lineAt } from './several-lines'

const draft = (note: string): TransactionLine => ({
  kind: 'transaction',
  date: '2026-12-18',
  walletId: 'cash',
  amount: 500,
  categoryId: null,
  itemId: null,
  productId: null,
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note,
  toFinish: true,
  priceBeforeDiscount: null,
  refund: false,
  rate: null,
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  periodStart: null,
  periodEnd: null,
  originalAmount: null,
  originalCurrency: null,
})
const read = (line: string) =>
  line.includes('bad') ? { cannotSave: `Cannot read ${line}` } : { draft: draft(line) }
const save = () => Promise.resolve(undefined)

const refuseTwo = (line: TransactionLine | TransferLine) =>
  Promise.resolve(line.note === 'two' ? 'No USD rate on 18 Dec' : undefined)

describe('entering several lines', () => {
  it('saves the readable lines in their order and leaves the others with the reason', async () => {
    const enter = vi.fn(save)

    const { saved, left } = await enterLines('one\nbad 1\ntwo\nbad 2\nthree', read, enter)

    expect(enter.mock.calls.flat()).toEqual([draft('one'), draft('two'), draft('three')])
    expect(saved).toEqual([draft('one'), draft('two'), draft('three')])
    expect(left).toEqual([
      { text: 'bad 1', reason: 'Cannot read bad 1' },
      { text: 'bad 2', reason: 'Cannot read bad 2' },
    ])
  })

  it('saves a transfer among ordinary lines, in its place', async () => {
    const transferDraft = {
      kind: 'transfer' as const,
      date: '2026-12-18',
      fromWalletId: 'cash',
      toWalletId: 'home',
      amountOut: 52_000,
      amountIn: null,
      tagIds: [],
      note: '',
    }
    const readBoth = (line: string) => (line.includes('>') ? { transferDraft } : read(line))
    const enter = vi.fn(save)

    const { saved, left } = await enterLines('one\n$cash > $home 520\ntwo', readBoth, enter)

    expect(enter.mock.calls.flat()).toEqual([draft('one'), transferDraft, draft('two')])
    expect(saved).toEqual([draft('one'), transferDraft, draft('two')])
    expect(left).toEqual([])
  })

  it('skips blank lines', async () => {
    expect(await enterLines('\none\n   \n\ntwo\n', read, save)).toEqual({
      saved: [draft('one'), draft('two')],
      left: [],
    })
  })

  it('leaves a line that saving refuses in its place among the unreadable ones', async () => {
    expect(await enterLines('one\ntwo\nbad', read, refuseTwo)).toEqual({
      saved: [draft('one')],
      left: [
        { text: 'two', reason: 'No USD rate on 18 Dec' },
        { text: 'bad', reason: 'Cannot read bad' },
      ],
    })
  })
})

describe('the line with the cursor', () => {
  it.each([
    [0, { start: 0, end: 3, text: 'one' }],
    [3, { start: 0, end: 3, text: 'one' }],
    [4, { start: 4, end: 4, text: '' }],
    [5, { start: 5, end: 8, text: 'two' }],
    [8, { start: 5, end: 8, text: 'two' }],
  ])('at %i', (cursor, line) => {
    expect(lineAt('one\n\ntwo', cursor)).toEqual(line)
  })
})
