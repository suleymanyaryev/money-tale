import { expect, it } from 'vitest'
import { inNameOrder, receiptName } from './photo-files'

const files = (...names: string[]) => names.map((name) => ({ name }))

it('reads the numbers in the names as numbers', () => {
  expect(inNameOrder(files('part 10.jpg', 'part 2.jpg', 'part 1.jpg'))).toEqual(
    files('part 1.jpg', 'part 2.jpg', 'part 10.jpg'),
  )
})

it('calls a receipt by its first file, and says how many more there are', () => {
  expect(receiptName(files('a.jpg'))).toBe('a.jpg')
  expect(receiptName(files('a.jpg', 'b.jpg', 'c.jpg'))).toBe('a.jpg +2')
})
