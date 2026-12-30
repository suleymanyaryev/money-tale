import { describe, expect, it } from 'vitest'
import { earlierLine } from './printed-text'

const found = (printed: string, ...earlier: string[]) => {
  const match = earlierLine(
    printed,
    earlier.map((printedText) => ({ printedText })),
  )
  return match && [match.line.printedText, match.isNear ? 'near' : 'same']
}

describe('the earlier line of a printed text', () => {
  it.each(['SUT 1L', 'sut 1l', ' Sut   1L '])('is the same for “%s”', (printed) => {
    expect(found(printed, 'Sut 1L')).toEqual(['Sut 1L', 'same'])
  })

  it.each([
    ['changed', 'SUD 1L'],
    ['changed at the start', 'ŞUT 1L'],
    ['changed at the end', 'SUT 1T'],
    ['missing', 'ST 1L'],
    ['missing at the end', 'SUT 1'],
    ['added', 'SUUT 1L'],
    ['added at the start', '*SUT 1L'],
    ['added at the end', 'SUT 1L.'],
  ])('is near with one letter %s', (_, printed) => {
    expect(found(printed, 'SUT 1L')).toEqual(['SUT 1L', 'near'])
  })

  it.each(['SUD 1T', 'SU 1T', 'SUTT 1LL', 'UST 1L', 'S 1L'])(
    'is none with two letters apart, as in “%s”',
    (printed) => {
      expect(found(printed, 'SUT 1L')).toBeUndefined()
    },
  )

  it('is near when one is the beginning of the other and has 6 letters', () => {
    expect(found('COREK AK 400G', 'corek ')).toBeUndefined()
    expect(found('COREK AK 400G', 'corek a')).toEqual(['corek a', 'near'])
    expect(found('COREKA', 'Coreka 400g')).toEqual(['Coreka 400g', 'near'])
    expect(found('COREK', 'Coreka 400g')).toBeUndefined()
  })

  it('is the newest, and the same text before a newer near one', () => {
    expect(found('SUT 1L', 'SUD 1L', 'sut 1l', 'SUT 1L')).toEqual(['sut 1l', 'same'])
    expect(found('SUT 1L', 'SUD 1L', 'SUT 2L')).toEqual(['SUD 1L', 'near'])
  })
})
