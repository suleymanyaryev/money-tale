import type { CategoryLine } from './category-lines'
import type { Side } from './side-of'

type KeyAndName = Pick<CategoryLine, 'key' | 'name'>

/** Of the lines with no category. Both sides may have some, and are walked as one list. */
export const noCategory = (side: Side): KeyAndName => ({ key: `none-${side}`, name: 'No category' })

/** Of what sits on a parent itself, beside its children. */
export const parentItself = (id: string, name: string): KeyAndName => ({
  key: `${id}-itself`,
  name: `${name} itself`,
})
