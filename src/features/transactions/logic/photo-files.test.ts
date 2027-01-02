import { expect, it } from 'vitest'
import { inNameOrder, receiptName, withAdded } from './photo-files'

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

const typed = (name: string, type: string, size = 1) => ({ name, type, size, lastModified: 0 })

it('adds pictures to those listed, in the order of their names', () => {
  const listed = [typed('part 2.jpg', 'image/jpeg')]
  const added = [typed('part 10.png', 'image/png'), typed('part 1.jpg', 'image/jpeg')]

  expect(withAdded(listed, added)).toEqual({
    files: [added[1], listed[0], added[0]],
    leftOut: 0,
  })
})

it('takes a HEIC by its name, as a drop may give it no type', () => {
  const heic = [typed('IMG_1.HEIC', ''), typed('IMG_2.heif', '')]

  expect(withAdded([], heic)).toEqual({ files: heic, leftOut: 0 })
})

it('leaves out what is no picture, and says how many', () => {
  const photo = typed('a.jpg', 'image/jpeg')
  const others = [typed('bill.pdf', 'application/pdf'), typed('notes', '')]

  expect(withAdded([photo], others)).toEqual({ files: [photo], leftOut: 2 })
})

it('lists a file once, however often it is added, but keeps another file of the same name', () => {
  const photo = typed('a.jpg', 'image/jpeg')
  const other = typed('a.jpg', 'image/jpeg', 2)

  expect(withAdded([photo], [{ ...photo }, other, { ...other }])).toEqual({
    files: [photo, other],
    leftOut: 0,
  })
})
