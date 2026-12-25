import { describe, expect, it } from 'vitest'
import { orderProblem, readAmountRange, readLimit } from './limits'

describe('two limits', () => {
  it.each([
    ['min', '100', 'max', '50', 'Type the smaller amount first.'],
    ['min', '50,5', 'max', '50.4', 'Type the smaller amount first.'],
    ['from', '2026-10-15', 'to', '2026-10-14', 'Type the earlier date first.'],
    ['from', '2026-11', 'to', '2026-10', 'Type the earlier date first.'],
    ['from', '2026-11', 'to', '2026-10-31', 'Type the earlier date first.'],
  ] as const)('refuse %s %s with %s %s', (least, from, most, to, reason) => {
    expect(orderProblem({ [least]: from, [most]: to })).toBe(reason)
  })

  it.each([
    { min: '50', max: '100' },
    { min: '9', max: '10' },
    { min: '50', max: '50.00' },
    { min: '50' },
    { max: '50' },
    { from: '2026-10-15', to: '2026-10' },
    { from: '2026-10', to: '2026-10-01' },
    { from: '2026-10', to: '2026-10' },
    { to: '2026-10' },
    {},
  ])('take %j', (values) => {
    expect(orderProblem(values)).toBeUndefined()
  })
})

describe('an amount limit', () => {
  it('takes a grouped number', () => {
    expect(readLimit('min', '1,840.50')).toEqual({ value: '1,840.50' })
    expect(readAmountRange('1,000..1,840.50')).toEqual({
      filters: [
        { field: 'min', value: '1,000' },
        { field: 'max', value: '1,840.50' },
      ],
    })
    expect(orderProblem({ min: '1,000', max: '999' })).toBe('Type the smaller amount first.')
  })
})
