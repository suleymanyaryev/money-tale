import { useEffect } from 'react'
import { useNextFocus, type FocusedPart } from '../stores/next-focus'

export function useTakeFocus(part: FocusedPart, fieldId: string) {
  useEffect(() => {
    const take = () => {
      if (useNextFocus.getState().part !== part) {
        return
      }
      useNextFocus.setState({ part: undefined })
      document.querySelector<HTMLElement>(`#${fieldId}`)?.focus()
    }
    take()
    return useNextFocus.subscribe(take)
  }, [part, fieldId])
}
