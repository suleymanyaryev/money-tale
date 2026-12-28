import { expect, it } from 'vitest'
import { withArticle } from './with-article'

it.each([
  ['event', 'an event'],
  ['item', 'an item'],
  ['person', 'a person'],
  ['unit', 'a unit'],
])('writes the article before "%s"', (noun, text) => {
  expect(withArticle(noun)).toBe(text)
})
