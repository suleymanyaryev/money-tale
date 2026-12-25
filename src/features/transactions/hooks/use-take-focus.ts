import { useEffect } from 'react'
import { useNextFocus } from '../stores/next-focus'

export function useTakeFocus(part: 'slip' | 'top-row', fieldId: string) {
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
