/**
 * Stored by name. The values for light and dark are the `--color-cat-*` tokens in
 * docs/branding/tokens.css. Never remove a name that has been released.
 */
export const categoryColors = [
  'green',
  'teal',
  'blue',
  'indigo',
  'purple',
  'pink',
  'red',
  'orange',
  'amber',
  'brown',
  'slate',
] as const

export type CategoryColor = (typeof categoryColors)[number]
