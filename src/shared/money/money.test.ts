import { describe, expect, it } from 'vitest'
import {
  convertMinor,
  divideMinor,
  editableAmount,
  formatAmount,
  impliedRate,
  parseAmount,
} from './money'

const value = (text: string) => parseAmount(text, 'TMT')

describe('parseAmount', () => {
  it.each([
    ['1840', 184_000],
    ['1840.50', 184_050],
    ['1840,50', 184_050],
    ['0.07', 7],
    ['12.5', 1250],
    ['  1 840.5 0 ', 184_050],
    ['-12.30', -1230],
    ['−12.30', -1230],
    ['-0', 0],
    ['', 0],
    [' '.repeat(3), 0],
  ])('reads %j as %i minor units', (text, minor) => {
    expect(value(text)).toEqual({ ok: true, minor })
  })

  it('reads a large amount exactly, which float maths on 19.99 * 100 would not', () => {
    expect(value('19.99')).toEqual({ ok: true, minor: 1999 })
    expect(value('0.29')).toEqual({ ok: true, minor: 29 })
    expect(value('1234567.89')).toEqual({ ok: true, minor: 123_456_789 })
  })

  it('reads the largest amount that is exact and refuses the next one', () => {
    expect(value('90071992547409.91')).toEqual({ ok: true, minor: Number.MAX_SAFE_INTEGER })
    expect(value('-90071992547409.91')).toEqual({ ok: true, minor: -Number.MAX_SAFE_INTEGER })
    expect(value('90071992547409.92')).toEqual({ ok: false, reason: 'That amount is too large.' })
    expect(value('90071992547409.93')).toEqual({ ok: false, reason: 'That amount is too large.' })
    expect(value('-90071992547409.93')).toEqual({ ok: false, reason: 'That amount is too large.' })
  })

  it('refuses a pasted card number', () => {
    expect(value('4111 1111 1111 1111')).toEqual({ ok: false, reason: 'That amount is too large.' })
  })

  it.each([
    ['1,840', 184_000],
    ['1,840.50', 184_050],
    ['1,234,567.89', 123_456_789],
    ['−1,840.50', -184_050],
    ['1,84', 184],
    ['0,5', 50],
  ])('reads %j, where a comma before three digits groups thousands', (text, minor) => {
    expect(value(text)).toEqual({ ok: true, minor })
  })

  it.each(['1.840', '0.001', '0,500', '1840,500', '1,234.567'])(
    'refuses %j for having more than two decimals',
    (text) => {
      expect(value(text)).toEqual({ ok: false, reason: 'Use at most 2 decimals.' })
    },
  )

  it.each([
    'abc',
    '12abc',
    '1.2.3',
    '1,2,3',
    '1.2,3',
    '1,84,5',
    '1.840,50',
    '--5',
    '5-',
    '+5',
    '1e3',
    '.',
    ',',
    '-',
    '1.',
  ])('refuses %j as not a number', (text) => {
    expect(value(text)).toEqual({ ok: false, reason: 'Type a number, such as 1840.50.' })
  })
})

describe('formatAmount', () => {
  it.each([
    [0, '0.00'],
    [5, '0.05'],
    [184_050, '1,840.50'],
    [100, '1.00'],
    [123_456_789, '1,234,567.89'],
    [-184_050, '−1,840.50'],
    [-5, '−0.05'],
  ])('writes %i as %s', (minor, text) => {
    expect(formatAmount(minor, 'TMT')).toBe(text)
  })
})

describe('editableAmount', () => {
  it.each([
    [0, '0.00'],
    [184_050, '1840.50'],
    [-184_050, '-1840.50'],
    [123_456_789, '1234567.89'],
  ])('writes %i as %s, which parseAmount reads back', (minor, text) => {
    expect(editableAmount(minor, 'TMT')).toBe(text)
    expect(value(text)).toEqual({ ok: true, minor })
  })
})

describe('convertMinor', () => {
  it.each([
    [312_400, 19.5, 6_091_800],
    [100, 1.005, 101],
    [1, 0.5, 1],
    [1, 0.49, 0],
    [3, 0.5, 2],
    [1000, 0.0000001, 0],
    [123_456_789, 19.8, 2_444_444_422],
    [0, 19.5, 0],
  ])('converts %i minor units at %f to %i', (minor, rate, converted) => {
    expect(convertMinor(minor, rate)).toBe(converted)
  })

  it('rounds a half away from zero, so a negative balance mirrors a positive one', () => {
    expect(convertMinor(-100, 1.005)).toBe(-101)
    expect(convertMinor(-1, 0.5)).toBe(-1)
    expect(convertMinor(-3, 0.5)).toBe(-2)
    expect(convertMinor(-1, 0.49)).toBe(0)
    expect(Object.is(convertMinor(-1, 0.49), 0)).toBe(true)
  })
})

describe('divideMinor', () => {
  it.each([
    [195_000, 19.5, 10_000],
    [1, 2, 1],
    [3, 2, 2],
    [1, 2.0001, 0],
    [100, 3, 33],
    [200, 3, 67],
    [201, 1.005, 200],
    [1000, 19.123456789, 52],
    [5, 0.0000001, 50_000_000],
    [5, 0.2, 25],
    [1, 0.08, 13],
    [0, 19.5, 0],
  ])('divides %i minor units by %f to %i', (minor, rate, converted) => {
    expect(divideMinor(minor, rate)).toBe(converted)
  })
})

describe('impliedRate', () => {
  it.each([
    [90_000, 'TMT', 5000, 'USD', 18],
    [-90_000, 'TMT', -5000, 'USD', 18],
    [5000, 'USD', 90_000, 'TMT', 0.0555556],
    [100_000, 'TMT', 5123, 'USD', 19.5198],
  ] as const)('of %i %s for %i %s is %f', (paid, paidIn, original, originalIn, rate) => {
    expect(impliedRate(paid, paidIn, original, originalIn)).toBe(rate)
  })
})
