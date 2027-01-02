import { useEffect, useState } from 'react'

const holdsFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') === true

/**
 * Takes the files dropped anywhere in the window while mounted, so a drop beside the target does
 * not make the browser open the file in place of the app. True while files are dragged over it.
 */
export function useDroppedFiles(onDrop: (files: File[]) => void) {
  const [isOver, setIsOver] = useState(false)
  useEffect(() => {
    const stop = new AbortController()
    const on = (type: 'dragover' | 'dragleave' | 'drop', act: (event: DragEvent) => void) =>
      globalThis.addEventListener(type, act, { signal: stop.signal })
    on('dragover', (event) => {
      if (!holdsFiles(event)) {
        return
      }
      event.preventDefault()
      setIsOver(true)
    })
    // A drag that leaves the window has no element it goes to.
    on('dragleave', (event) => {
      if (event.relatedTarget === null) {
        setIsOver(false)
      }
    })
    on('drop', (event) => {
      if (!holdsFiles(event)) {
        return
      }
      event.preventDefault()
      setIsOver(false)
      onDrop([...event.dataTransfer!.files])
    })
    return () => stop.abort()
  }, [onDrop])
  return isOver
}
