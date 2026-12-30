import type { Change } from './compared'
import type { Side } from './side-of'

/** Whether more on a side is green or red. */
export const moreIsOn = (side: Side) => (side === 'income' ? 'good' : 'bad')

/** The class of a change: green, red, or none for one that is about the same as before. */
export function changeColor({ by, isAboutSame }: Change, moreIs: 'good' | 'bad') {
  if (isAboutSame) {
    return undefined
  }
  return by > 0 === (moreIs === 'good') ? 'text-good' : 'text-danger'
}
