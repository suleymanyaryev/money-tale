import { useEffect, useRef, useState } from 'react'

/**
 * Gives the keyboard from the filter line to the first row. Until the rows are those of the filters
 * the box around them holds it, as a row may go.
 */
export function useLineToList(isRead: boolean) {
  const boxRef = useRef<HTMLDivElement>(null)
  // Raised each time the line gives the keyboard away.
  const [asked, setAsked] = useState(0)
  const answeredRef = useRef(0)
  useEffect(() => {
    // No handler of the parent changes it: the answer of the database does.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (!isRead || asked === answeredRef.current) {
      return
    }
    answeredRef.current = asked
    // The keyboard may have gone elsewhere while the rows were read.
    if (boxRef.current?.matches(':focus')) {
      boxRef.current.querySelector<HTMLElement>('[aria-pressed][tabindex="0"]')?.focus()
    }
  }, [asked, isRead])

  function toList() {
    boxRef.current?.focus()
    setAsked((count) => count + 1)
  }
  return { boxRef, toList }
}
