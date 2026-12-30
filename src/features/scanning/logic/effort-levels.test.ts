import { describe, expect, it } from 'vitest'
import { effortsOf, forModel } from './effort-levels'

const models = [
  { id: 'silent' },
  { id: 'router', efforts: ['max', 'xhigh', 'high', 'low', 'none', 'ultra'] },
  { id: 'no-levels', efforts: [] },
]

describe('the levels of a model', () => {
  it.each([
    ['silent', ['low', 'medium', 'high']],
    ['router', ['none', 'low', 'high', 'xhigh', 'max', 'ultra']],
    ['no-levels', []],
    ['not in the list', ['low', 'medium', 'high']],
  ])('of %s are those of the list, from low to high, or the usual three', (model, levels) => {
    expect(effortsOf(models, model)).toEqual(levels)
  })

  it('are the usual three when the list did not load', () => {
    expect(effortsOf(undefined, 'router')).toEqual(['low', 'medium', 'high'])
  })
})

describe('another model', () => {
  it.each([
    ['router', 'xhigh', {}],
    ['router', 'medium', { effort: null }],
    ['silent', 'medium', {}],
    ['silent', 'xhigh', { effort: null }],
    ['no-levels', 'low', { effort: null }],
    ['no-levels', null, {}],
  ])('%s with the level %s', (model, effort, change) => {
    expect(forModel(models, model, effort)).toEqual({ model, ...change })
  })
})
