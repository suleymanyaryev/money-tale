import { expect, it } from 'vitest'
import { photoSize } from './photo-size'

it.each([
  [
    { width: 4096, height: 3072 },
    { width: 2048, height: 1536 },
  ],
  [
    { width: 3024, height: 4032 },
    { width: 1536, height: 2048 },
  ],
  [
    { width: 1000, height: 6000 },
    { width: 341, height: 2048 },
  ],
  [
    { width: 2048, height: 1000 },
    { width: 2048, height: 1000 },
  ],
  [
    { width: 640, height: 480 },
    { width: 640, height: 480 },
  ],
  // A strip so narrow that it would round to no width at all.
  [
    { width: 1, height: 9000 },
    { width: 1, height: 2048 },
  ],
])('draws a photo of %o at %o', (photo, drawn) => {
  expect(photoSize(photo)).toEqual(drawn)
})
