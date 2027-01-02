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

interface TypedFile extends NamedFile {
  type: string
}

/** A dropped HEIC often comes with no type, so its name has to do. */
const isPicture = ({ name, type }: TypedFile) =>
  type.startsWith('image/') || /\.hei[cf]$/i.test(name)

/** The pictures among `added` join those listed. `leftOut` counts the rest. */
export function withAdded<T extends TypedFile>(listed: T[], added: T[]) {
  const pictures = added.filter((file) => isPicture(file))
  return {
    files: inNameOrder([...listed, ...pictures]),
    leftOut: added.length - pictures.length,
  }
}
