import { describe, expect, it } from 'vitest'
import { matchesCsv, type CsvRow } from './matches-csv'

const header =
  'date,wallet,amount,currency,category,parent category,item,product,quantity,unit,size,size unit,people,tags,event,shop,note,to finish,period start,period end,original amount,original currency,rate,receipt id,transfer id'

const byteOrderMark = '\u{FEFF}'

const bare: CsvRow = {
  date: '2026-12-18',
  wallet: 'Cash',
  amount: -1250,
  currency: 'TMT',
  category: 'Food',
  parentCategory: null,
  item: null,
  product: null,
  quantity: null,
  unit: null,
  size: null,
  sizeUnit: null,
  people: '[]',
  tags: '[]',
  event: null,
  shop: null,
  note: '',
  toFinish: 0,
  periodStart: null,
  periodEnd: null,
  originalAmount: null,
  originalCurrency: null,
  rate: 1,
  receiptId: null,
  transferId: null,
}

const line = (row: Partial<CsvRow>) => matchesCsv([{ ...bare, ...row }]).split('\r\n', 2)[1]

describe('the text of the file', () => {
  it('has a byte order mark and a header row, and fills every column', () => {
    const text = matchesCsv([
      {
        ...bare,
        wallet: 'Card',
        category: 'Cafe',
        parentCategory: 'Food',
        item: 'Washing powder',
        product: 'Persil 3kg',
        quantity: 2000,
        unit: 'pack',
        size: 3000,
        sizeUnit: 'kg',
        people: '["Father","Wife"]',
        tags: '["gift","home-ag"]',
        event: 'Ramadan',
        shop: 'Bazaar',
        note: 'for the house',
        toFinish: 1,
        periodStart: '2026-10',
        periodEnd: '2026-11',
        originalAmount: -500,
        originalCurrency: 'USD',
        rate: 19.5,
        receiptId: 'r1',
        transferId: 't1',
      },
    ])
    expect(text).toBe(
      `${byteOrderMark}${header}\r\n2026-12-18,Card,-12.50,TMT,Cafe,Food,Washing powder,Persil 3kg,2,pack,3,kg,"Father, Wife","gift, home-ag",Ramadan,Bazaar,for the house,yes,2026-10,2026-11,-5.00,USD,19.5,r1,t1\r\n`,
    )
  })

  it('leaves an empty value as an empty cell, also a mark that is not set', () => {
    expect(line({ category: null })).toBe('2026-12-18,Cash,-12.50,TMT,,,,,,,,,,,,,,,,,,,1,,')
  })

  it('writes amounts as signed decimals with no thousands separator', () => {
    expect(line({ amount: 123_456_700 })).toContain(',1234567.00,TMT,')
    expect(line({ amount: 0 })).toContain(',0.00,TMT,')
    expect(line({ amount: 5, currency: 'USD' })).toContain(',0.05,USD,')
    expect(line({ quantity: 1210, size: 500 })).toContain(',1.21,,0.5,')
  })

  it('keeps Turkmen and Russian names, and quotes a comma, a quote and a line break', () => {
    const [, row] = matchesCsv([
      {
        ...bare,
        wallet: 'Nagt pul, öý',
        item: 'Peýnir “ak”',
        product: 'Молоко 3,2%',
        shop: 'Aşgabat bazary',
        people: '["Отец","Ýigit"]',
        note: 'Сыр, "свежий"\nşu gün',
      },
    ]).split('\r\n', 2)
    expect(row).toBe(
      '2026-12-18,"Nagt pul, öý",-12.50,TMT,Food,,Peýnir “ak”,"Молоко 3,2%",,,,,"Ýigit, Отец",,,Aşgabat bazary,"Сыр, ""свежий""\nşu gün",,,,,,1,,',
    )
  })

  it('has a line for each row, in their order, and the header alone with none', () => {
    expect(matchesCsv([])).toBe(`${byteOrderMark}${header}\r\n`)
    const lines = matchesCsv([bare, { ...bare, date: '2026-12-17' }]).split('\r\n')
    expect(lines.map((one) => one.slice(0, 10)).slice(1)).toEqual(['2026-12-18', '2026-12-17', ''])
  })

  it('puts the people and the tags in the Turkmen order, as the screen does', () => {
    expect(line({ people: '["Zebra","Çary","Cat"]', tags: '["zebra","çaý","cat"]' })).toContain(
      ',"Cat, Çary, Zebra","cat, çaý, zebra",',
    )
  })
})
