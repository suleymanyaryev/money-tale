// Below this, two of the tested models misread amounts.
const longestSide = 2048

/** The size a photo is drawn at before it is sent. A smaller photo is not made larger. */
export function photoSize({ width, height }: { width: number; height: number }) {
  const scale = Math.min(1, longestSide / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}
