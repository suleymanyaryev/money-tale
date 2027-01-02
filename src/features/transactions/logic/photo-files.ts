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

interface ListedFile extends NamedFile {
  type: string
  size: number
  lastModified: number
}

/** A dropped HEIC often comes with no type, so its name has to do. */
const isPicture = ({ name, type }: ListedFile) =>
  type.startsWith('image/') || /\.hei[cf]$/i.test(name)

const isSameFile = (a: ListedFile, b: ListedFile) =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified

/**
 * The pictures among `added` join those listed, each file once. `leftOut` counts what was no
 * picture.
 */
export function withAdded<T extends ListedFile>(listed: T[], added: T[]) {
  const pictures = added.filter((file) => isPicture(file))
  const files = [...listed]
  for (const picture of pictures) {
    if (files.every((file) => !isSameFile(file, picture))) {
      files.push(picture)
    }
  }
  return { files: inNameOrder(files), leftOut: added.length - pictures.length }
}
