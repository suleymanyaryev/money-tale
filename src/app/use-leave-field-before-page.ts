import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { setLeavingPage } from '@/shared/ui/leaving-page'

/**
 * A field that saves when it is left is removed with its page, and a removed field is never left. So
 * the field with the keyboard is left first, by every way to another page: a key, the palette, Back.
 */
export function useLeaveFieldBeforePage() {
  const router = useRouter()
  useEffect(() => {
    const stopBefore = router.subscribe('onBeforeNavigate', ({ pathChanged }) => {
      // The search part of the address changes under a field that is typed in, which keeps the keyboard.
      if (!pathChanged) {
        return
      }
      // The page stays until the next one is loaded, so a field cannot tell by being there.
      setLeavingPage(true)
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
    })
    const stopResolved = router.subscribe('onResolved', () => setLeavingPage(false))
    return () => {
      stopBefore()
      stopResolved()
    }
  }, [router])
}
