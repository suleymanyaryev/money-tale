import { expect, it } from 'vitest'
import { countText } from './count-text'

it.each([
  [999, '999'],
  [1204, '1,204'],
])('writes %d with its digit groups', (count, text) => {
  expect(countText(count)).toBe(text)
})
