/** How a word shows what it was meant as, also when it cannot be read. The last one is for a bare name. */
const looks: [RegExp, string][] = [
  [/^@/, 'person'],
  [/^\^/, 'event'],
  [/^shop:/, 'shop'],
  [/^\//, 'category'],
  [/^x\d/i, 'quantity'],
  [/^\*/, 'price per unit'],
  [/^(?:was:|[-−].*%$)/, 'discount'],
  [/^orig:/, 'original amount'],
  [/^period:/, 'period'],
  [/^rate:/, 'rate'],
  [/^fee:/, 'fee'],
  [/^!/, '!refund mark'],
  [/^\?/, '? mark'],
  [/^(?!\w+:|[$>=;#]|[+\-−]?[\d.,][\d.,+\-−]*$)/, 'item'],
]

export const meantAs = (word: string) => looks.find(([look]) => look.test(word))?.[1]
