import { expect, it } from 'vitest'
import { downloadText } from './download-text'

it.each([
  [0, 'Downloading 0.5.0… 0%'],
  [0.409, 'Downloading 0.5.0… 40%'],
  [0.999, 'Downloading 0.5.0… 99%'],
  [1, 'Installing 0.5.0…'],
  [undefined, 'Downloading 0.5.0…'],
])('says how far the download is: %s', (share, text) => {
  expect(downloadText('0.5.0', share)).toBe(text)
})
