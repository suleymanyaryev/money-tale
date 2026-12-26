import { describe, expect, it, vi } from 'vitest'
import type { TransactionLine } from './read-ordinary-line'
import type { TransferLine } from './read-transfer'
import { enteredResult, enterLines, lineAt, lineReader, marksOf, staysText } from './several-lines'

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
      { text: 'bad 1', reason: 'Cannot read bad 1', refusedOnSave: false },
      { text: 'bad 2', reason: 'Cannot read bad 2', refusedOnSave: false },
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
        { text: 'two', reason: 'No USD rate on 18 Dec', refusedOnSave: true },
        { text: 'bad', reason: 'Cannot read bad', refusedOnSave: false },
      ],
    })
  })
})

const left = (...reasons: string[]) => ({
  saved: [],
  left: reasons.map((reason) => ({ text: 'tea', reason, refusedOnSave: false })),
})

describe('what is said after an entering', () => {
  it.each([
    [left('no category'), true, 'Nothing saved', ''],
    [left('Add an amount'), false, 'Nothing saved', '. Add an amount'],
    [left('no category', 'Add an amount'), true, '0 saved, 2 left', ''],
    [left('Add an amount', 'no category'), false, '0 saved, 2 left', '. Add an amount'],
  ])(
    'gives the reason of the first line that stayed apart, and none of a word: %j',
    (outcome, ofWord, text, why) => {
      expect(enteredResult(outcome, ofWord)).toEqual({ text, why, refused: true })
    },
  )

  it('joins the reason that saving refused a line with a colon', () => {
    const refused = { text: 'tea', reason: 'a fee must be above zero', refusedOnSave: true }

    expect(enteredResult({ saved: [], left: [refused] }, false)).toEqual({
      text: 'Nothing saved',
      why: ': a fee must be above zero',
      refused: true,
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

/** `bad` is a piece that cannot be read, and a line with `lacks` or an empty one has nothing to save. */
const readLine = (text: string) => {
  const at = text.indexOf('bad')
  if (at !== -1) {
    const piece = { kind: 'unreadable' as const, start: at, end: at + 3, reason: 'No bad' }
    return { text, reading: { pieces: [piece] } }
  }
  const nothing = text.includes('lacks') || text.trim() === ''
  return { text, reading: { pieces: [], draft: nothing ? undefined : draft(text) } }
}
const linesOf = (text: string) => text.split('\n').map((line) => readLine(line))
const said = (text: string, cursorLine: number) => {
  const lines = linesOf(text)
  return staysText(lines, marksOf(lines, cursorLine))
}

describe('the lines that are marked', () => {
  it('are those with a piece that cannot be read, also the one with the cursor', () => {
    expect(marksOf(linesOf('one\ntwo bad\nthree\nbad four'), 3)).toEqual([
      { line: 1, text: 'two bad', pieces: [{ start: 4, end: 7 }] },
      { line: 3, text: 'bad four', pieces: [{ start: 0, end: 3 }] },
    ])
  })

  it('are those with nothing to save, but not the one with the cursor', () => {
    const lines = linesOf('lacks one\ntwo\nlacks three')

    expect(marksOf(lines, 2)).toEqual([{ line: 0, text: 'lacks one', pieces: [] }])
    expect(marksOf(lines, 1)).toEqual([
      { line: 0, text: 'lacks one', pieces: [] },
      { line: 2, text: 'lacks three', pieces: [] },
    ])
  })

  it('are never the empty ones', () => {
    expect(marksOf(linesOf('lacks\n\n   \none'), 3)).toEqual([
      { line: 0, text: 'lacks', pieces: [] },
    ])
  })
})

describe('the hint text for marked lines', () => {
  it.each([
    ['one\ntwo bad\nthree\nlacks four\nfive', 'Enter saves 3 lines · lines 2 and 4 will stay'],
    ['one\n\nbad', 'Enter saves 1 line · line 3 will stay'],
    ['bad\nbad\none\nbad\ntwo', 'Enter saves 2 lines · lines 1, 2 and 4 will stay'],
    ['bad\nbad\none\nbad\nbad', 'Enter saves 1 line · 4 lines will stay'],
    ['bad\nlacks', 'Enter saves no line · lines 1 and 2 will stay'],
  ])('says how many lines Enter saves and which stay: %j', (text, hint) => {
    expect(said(text, 99)).toBe(hint)
  })

  it('leaves the line being typed out of both', () => {
    expect(said('one\nbad\nlacks', 2)).toBe('Enter saves 1 line · line 2 will stay')
  })

  it('is not there when no line is marked, or when there is one line only', () => {
    expect(said('one\ntwo\nlacks', 2)).toBeUndefined()
    expect(said('bad', 0)).toBeUndefined()
    expect(said('\nbad\n', 0)).toBeUndefined()
  })
})

describe('reading every line', () => {
  it('gives each line with its reading, and reads a line again only when its text is new', () => {
    const read = vi.fn((line: string) => line.toUpperCase())
    const readAll = lineReader(read)

    expect(readAll('one\ntwo\none')).toEqual([
      { text: 'one', reading: 'ONE' },
      { text: 'two', reading: 'TWO' },
      { text: 'one', reading: 'ONE' },
    ])
    expect(readAll('one\ntwo!')).toEqual([
      { text: 'one', reading: 'ONE' },
      { text: 'two!', reading: 'TWO!' },
    ])
    expect(read.mock.calls.flat()).toEqual(['one', 'two', 'two!'])
  })

  it('forgets a line that is no longer in the text', () => {
    const read = vi.fn((line: string) => line)
    const readAll = lineReader(read)

    readAll('one')
    readAll('two')
    readAll('one')

    expect(read).toHaveBeenCalledTimes(3)
  })
})
