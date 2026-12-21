import { expect, it } from 'vitest'
import { oneWord } from './one-word'

it('writes each space as _', () => {
  expect(oneWord('Fruits & veggies')).toBe('Fruits_&_veggies')
})

it('leaves a name of one word as it is', () => {
  expect(oneWord('home-ag')).toBe('home-ag')
})
