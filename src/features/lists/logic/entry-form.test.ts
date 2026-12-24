import { describe, expect, it } from 'vitest'
import { checkEntryForm, checkUnitForm } from './entry-form'

const values = (name: string, startDate = '', endDate = '') => ({ name, startDate, endDate })

it('trims the name', () => {
  expect(checkEntryForm(values('  My wife '))).toEqual({
    ok: true,
    draft: { name: 'My wife', startDate: null, endDate: null },
  })
})

it.each(['', ' '.repeat(3)])('asks for a name when it is %j', (name) => {
  expect(checkEntryForm(values(name))).toEqual({ ok: false, errors: { name: 'Type a name.' } })
})

it('refuses an underscore, which the quick line reads as a space', () => {
  expect(checkEntryForm(values('home_ag'))).toEqual({
    ok: false,
    errors: { name: 'A name cannot have _ in it. Use a space.' },
  })
})

describe('the dates of an event', () => {
  it.each([
    ['a start only', '2026-11-02', '', '2026-11-02', null],
    ['an end only', '', '2026-11-20', null, '2026-11-20'],
    ['both', '2026-11-02', '2026-11-20', '2026-11-02', '2026-11-20'],
    ['both on one day', '2026-11-02', '2026-11-02', '2026-11-02', '2026-11-02'],
  ])('takes %s, and an empty field as none', (_, start, end, startDate, endDate) => {
    expect(checkEntryForm(values('Trip', start, end))).toEqual({
      ok: true,
      draft: { name: 'Trip', startDate, endDate },
    })
  })

  it.each(['18.12.2026', '2026-12-32', '18'])('refuses %j as a start or an end', (text) => {
    const problem = 'Type a date, such as 2026-12-18.'
    expect(checkEntryForm(values('Trip', text, '2026-11-20'))).toEqual({
      ok: false,
      errors: { startDate: problem },
    })
    expect(checkEntryForm(values('Trip', '2026-11-02', text))).toEqual({
      ok: false,
      errors: { endDate: problem },
    })
  })

  it('refuses an end before the start, under the end field', () => {
    expect(checkEntryForm(values('Trip', '2026-11-02', '2026-11-01'))).toEqual({
      ok: false,
      errors: { endDate: 'The end cannot be before the start.' },
    })
  })
})

describe('the name of a unit', () => {
  it('is trimmed, and may have an underscore', () => {
    expect(checkUnitForm(values(' six_pack '))).toMatchObject({
      ok: true,
      draft: { name: 'six_pack' },
    })
  })

  it.each([
    ['', 'Type a name.'],
    ['big pack', 'A unit name is one word that starts with a letter, such as pack.'],
    ['6pack', 'A unit name is one word that starts with a letter, such as pack.'],
  ])('refuses %j', (name, reason) => {
    expect(checkUnitForm(values(name))).toEqual({ ok: false, errors: { name: reason } })
  })
})
