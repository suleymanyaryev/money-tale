export const currencies = [
  { code: 'TMT', name: 'Turkmen manat', decimals: 2 },
  { code: 'USD', name: 'US dollar', decimals: 2 },
  { code: 'EUR', name: 'Euro', decimals: 2 },
  { code: 'GBP', name: 'British pound', decimals: 2 },
  { code: 'RUB', name: 'Russian rouble', decimals: 2 },
  { code: 'TRY', name: 'Turkish lira', decimals: 2 },
  { code: 'CNY', name: 'Chinese yuan', decimals: 2 },
] as const

export type CurrencyCode = (typeof currencies)[number]['code']
