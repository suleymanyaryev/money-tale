export const currencies = [
  { code: 'TMT', name: 'Turkmen manat' },
  { code: 'USD', name: 'US dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British pound' },
  { code: 'RUB', name: 'Russian rouble' },
  { code: 'TRY', name: 'Turkish lira' },
  { code: 'CNY', name: 'Chinese yuan' },
] as const

export type CurrencyCode = (typeof currencies)[number]['code']
