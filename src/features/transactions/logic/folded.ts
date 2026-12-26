import type { GridField } from './cell-value'

/** The fields with no column in a narrow grid, where the More cell holds them. */
export type Folded = readonly GridField[]

const steps = {
  none: [],
  notes: ['event', 'note'],
  tags: ['event', 'note', 'tags'],
  people: ['event', 'note', 'tags', 'people'],
} satisfies Record<string, Folded>

/** With no receipt open the people never fold, as the person is what tells a debt row from others. */
export function foldedAt(width: number, onReceipt: boolean): Folded {
  if (width >= 1024) {
    return steps.none
  }
  if (width >= 800) {
    return steps.notes
  }
  return onReceipt && width < 560 ? steps.people : steps.tags
}
