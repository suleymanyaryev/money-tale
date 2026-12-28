// Turkmen puts Ç, Ä, Ž, Ň, Ö, Ş, Ü and Ý where its alphabet does. Russian sorts as it should in it too.
const collator = new Intl.Collator('tk', { sensitivity: 'accent' })

export const compareNames = (a: string, b: string) => collator.compare(a, b)
