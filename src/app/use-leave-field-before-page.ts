import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'

/**
 * A field that saves when it is left is removed with its page, and a removed field is never left. So
 * the field with the keyboard is left first, by every way to another page: a key, the palette, Back.
 */
export function useLeaveFieldBeforePage() {
  const router = useRouter()
  useEffect(
    () =>
      router.subscribe('onBeforeNavigate', ({ pathChanged }) => {
        // The search part of the address changes under a field that is typed in, which keeps the keyboard.
        if (pathChanged && document.activeElement instanceof HTMLElement) {
          document.activeElement.blur()
        }
      }),
    [router],
  )
}
