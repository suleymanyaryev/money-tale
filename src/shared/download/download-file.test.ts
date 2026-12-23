import { afterEach, expect, it, vi } from 'vitest'
import { downloadFile } from './download-file'

afterEach(() => vi.restoreAllMocks())

it('downloads the text as a file with the name and the type', async () => {
  const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:the-file')
  const clicked: string[][] = []
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clicked.push([this.download, this.href])
  })

  // Excel reads Turkmen and Russian letters right only when the file keeps this mark.
  const byteOrderMark = String.fromCodePoint(0xfe_ff)
  downloadFile('money.csv', `${byteOrderMark}nagt,1`, 'text/csv')

  expect(clicked).toEqual([['money.csv', 'blob:the-file']])
  const blob = createUrl.mock.calls[0]![0] as Blob
  expect(blob.type).toBe('text/csv')
  expect(new Uint8Array(await blob.arrayBuffer())).toEqual(
    new TextEncoder().encode(`${byteOrderMark}nagt,1`),
  )
})
