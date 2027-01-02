import { useLayoutEffect, useRef } from 'react'
import { isLeavingPage } from '@/shared/ui/leaving-page'
import { showMessage } from '@/shared/undo/undo-store'

/**
 * For the sentence of a refusal shown beside a field, until the field is typed in or saved again. A
 * field left before its page is, as when the palette opens, has its answer there already, and the
 * refused text goes with the page. So the sentence is then a message.
 */
export function useShownRefusal() {
  const shownRef = useRef<string>(undefined)
  useLayoutEffect(
    () => () => {
      if (shownRef.current !== undefined && isLeavingPage()) {
        showMessage(shownRef.current)
      }
    },
    [],
  )
  return shownRef
}
