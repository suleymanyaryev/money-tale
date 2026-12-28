/** "Unit" sounds as if it starts with a consonant, so u is left out. */
export const withArticle = (noun: string) => `${/^[aeio]/.test(noun) ? 'an' : 'a'} ${noun}`
