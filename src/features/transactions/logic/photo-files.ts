interface NamedFile {
  name: string
}

// eslint-disable-next-line no-restricted-syntax -- `compareNames` puts `10` before `2`.
const collator = new Intl.Collator('en', { numeric: true })

/** As a camera numbers them: `2` comes before `10`. */
export const inNameOrder = <T extends NamedFile>(files: T[]) =>
  files.toSorted((a, b) => collator.compare(a.name, b.name))

/** What a receipt is called before its shop is read. */
export const receiptName = (files: NamedFile[]) =>
  files.length > 1 ? `${files[0]!.name} +${files.length - 1}` : (files[0]?.name ?? '')
