import { useEffect, type ReactNode } from 'react'
import { enterPage, giveKeyboardBack, usePaneStore } from './pane-moves'

/** Wraps the panes of a page: puts the keyboard in the entry pane when the page opens. */
export function Panes({ entry, children }: { entry: number; children: ReactNode }) {
  useEffect(() => usePaneStore.setState({ entry }))
  useEffect(() => {
    enterPage()
    const onKeyDown = () => {
      if (document.activeElement === document.body || document.activeElement === null) {
        giveKeyboardBack()
      }
    }
    globalThis.addEventListener('keydown', onKeyDown)
    return () => globalThis.removeEventListener('keydown', onKeyDown)
  }, [])
  return children
}
