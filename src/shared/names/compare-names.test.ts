import { expect, it } from 'vitest'
import { compareNames } from './compare-names'

it('puts a Turkmen letter where the alphabet does', () => {
  // Without the Turkmen order, Ç counts as C and "Çaý" goes before "Cut".
  expect(['Dog', 'Çaý', 'Cut', 'Cat'].toSorted(compareNames)).toEqual(['Cat', 'Cut', 'Çaý', 'Dog'])
})

it('takes names that differ only in case as equal', () => {
  expect(compareNames('apple', 'Apple')).toBe(0)
})
