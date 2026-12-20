import { describe, expect, it } from 'vitest'
import { checkResolver } from './check-resolver'

const resolver = checkResolver((values: { name: string; note: string }) =>
  values.name
    ? { ok: true, draft: { title: values.name } }
    : { ok: false, errors: { name: 'Type a name.', note: undefined } },
)

const call = (values: { name: string; note: string }) =>
  resolver(values, undefined, { fields: {}, shouldUseNativeValidation: false })

describe('checkResolver', () => {
  it('hands the draft over when the check passes', () => {
    expect(call({ name: 'Cash', note: '' })).toEqual({ values: { title: 'Cash' }, errors: {} })
  })

  it('gives each reason to its field and leaves out fields without one', () => {
    expect(call({ name: '', note: '' })).toEqual({
      values: {},
      errors: { name: { type: 'check', message: 'Type a name.' } },
    })
  })
})
