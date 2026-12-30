/** The brands of images that are packed with HEVC. `mif1` is not one: an AVIF may have it too. */
const heicBrands = new Set(['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx', 'hevm', 'hevs'])

/** Whether a file is a HEIC, from its first bytes: its name and its type may be wrong or missing. */
export function isHeic(start: Uint8Array) {
  const text = String.fromCodePoint(...start)
  if (text.slice(4, 8) !== 'ftyp') {
    return false
  }
  // The box starts with its size. The main brand is at 8, a version at 12, and the other brands follow.
  const size = new DataView(start.buffer, start.byteOffset).getUint32(0)
  const brands = text.slice(8, 12) + text.slice(16, size)
  return (brands.match(/.{4}/gs) ?? []).some((brand) => heicBrands.has(brand))
}
