import { useEffect, type ReactNode } from 'react'
import { enterPage, giveKeyboardBack, usePaneStore } from './pane-moves'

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
