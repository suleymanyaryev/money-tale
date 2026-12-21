import { expect, it } from 'vitest'
import { checkEntryForm } from './entry-form'

it('trims the name', () => {
  expect(checkEntryForm({ name: '  My wife ' })).toEqual({ ok: true, draft: { name: 'My wife' } })
})

it.each(['', ' '.repeat(3)])('asks for a name when it is %j', (name) => {
  expect(checkEntryForm({ name })).toEqual({ ok: false, errors: { name: 'Type a name.' } })
})
