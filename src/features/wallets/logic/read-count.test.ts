import { describe, expect, it } from 'vitest'
import { readCount } from './read-count'

const read = (text: string) => readCount(text, 41_250, 'TMT')

describe('reading a counted amount', () => {
  it.each([
    ['400', 40_000, -1250],
    ['300+80+20', 40_000, -1250],
    ['412,5', 41_250, 0],
    ['420.75', 42_075, 825],
    ['0', 0, -41_250],
    ['-5', -500, -41_750],
    ['−5', -500, -41_750],
  ])('reads %j and its difference from the balance', (text, counted, difference) => {
    expect(read(text)).toEqual({ ok: true, counted, difference })
  })

  const oddSum = 'Type a number, such as 1840.50, or a sum, such as 300+80+20.'
  it.each([
    ['', 'Type a number, such as 1840.50.'],
    [' + ', 'Type a number, such as 1840.50.'],
    ['four', 'Type a number, such as 1840.50.'],
    ['300+x', 'Type a number, such as 1840.50.'],
    ['1.234', 'Use at most 2 decimals.'],
    ['300+', oddSum],
    ['+300', oddSum],
    ['300++20', oddSum],
    ['300+-20', oddSum],
    ['-300+20', oddSum],
    ['300+−20', oddSum],
  ])('refuses %j', (text, reason) => {
    expect(read(text)).toEqual({ ok: false, reason })
  })
})
