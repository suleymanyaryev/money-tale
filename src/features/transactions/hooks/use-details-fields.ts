import { useEffect, useRef, type KeyboardEvent } from 'react'
import type { DetailField } from '../logic/details'
import { detailsEditKey, detailsKey, type DetailsAction } from '../logic/details-keys'
import type { TransferField } from '../logic/transfer-details'
import { useDetails } from '../stores/details'
import { selectField } from '../utils/details-selection'
import { leaveDetails } from '../utils/details-state'
import { focusList } from '../utils/focus-list'

/** The fields of the details pane under the keyboard. `all` is every field there can be, `fields` those shown. */
export function useDetailsFields<Field extends DetailField | TransferField>(
  all: readonly Field[],
  fields: Field[],
) {
  // One that is not shown, as the product of a transaction with none, gives way to the next.
  const field = useDetails((state) => state.field)
  const place = all.findIndex((candidate) => candidate === field)
  const at = fields.findIndex((shown) => all.indexOf(shown) >= place)
  const current = fields[at]!
  const editing = useDetails((state) => state.editing)
  const focus = useDetails((state) => state.focus)
  // Held by the current field while it is not edited, so the keys go to it.
  const focusRef = useRef<HTMLTableCellElement>(null)
  useEffect(() => {
    if (focus) {
      focusRef.current?.focus()
    }
  }, [focus, current, editing])

  function onKeyDown(
    event: KeyboardEvent,
    act: (kind: Exclude<DetailsAction['kind'], 'select' | 'list'>) => void,
  ) {
    const action = detailsKey(event, { at, count: fields.length, field: current })
    if (!action) {
      return
    }
    event.preventDefault()
    if (action.kind === 'select') {
      selectField(fields[action.at]!)
    } else if (action.kind === 'list') {
      focusList()
    } else {
      act(action.kind)
    }
  }

  /** Whether the edit is to be kept. */
  function endEdit(key: Parameters<typeof detailsEditKey>[0] | undefined) {
    if (!key) {
      // The focus moved elsewhere, and stays there.
      leaveDetails()
      return true
    }
    const action = detailsEditKey(key, { at, count: fields.length })
    const isKept = action?.kind === 'keep'
    selectField(isKept ? fields[action.to]! : current)
    return isKept
  }

  return { current, editing, focusRef, onKeyDown, endEdit }
}
