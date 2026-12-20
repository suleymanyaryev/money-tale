import { useEffect, useMemo, useState } from 'react'
import { useCommands, type Command } from '@/shared/commands/commands'
import { Button } from '@/shared/ui/button'
import { showMessage, useUndoStore } from './undo-store'

const showFor = 6000

async function runUndo(undo: () => Promise<void>) {
  useUndoStore.setState({ message: undefined })
  try {
    await undo()
  } catch (error) {
    console.error('Could not undo', error)
    showMessage('Could not undo.')
  }
}

/** Mount once in the app shell. */
export function UndoMessage() {
  const message = useUndoStore((state) => state.message)
  // Remembers which message has the focus, so that a later message does not inherit the pause.
  const [focused, setFocused] = useState<typeof message>()

  useEffect(() => {
    if (!message || focused === message) {
      return
    }
    const timer = setTimeout(() => useUndoStore.setState({ message: undefined }), showFor)
    return () => clearTimeout(timer)
  }, [message, focused])

  const undo = message?.undo
  const commands = useMemo<Command[]>(
    () => (undo ? [{ id: 'undo', title: 'Undo', run: () => void runUndo(undo) }] : []),
    [undo],
  )
  useCommands(commands)

  return (
    <div role="status">
      {message && (
        <div
          className="mt-2 flex items-center gap-3 rounded-xl border border-field bg-surface p-3 shadow-lg"
          onFocus={() => setFocused(message)}
          onBlur={() => setFocused(undefined)}
        >
          <p className="min-w-0 flex-1">{message.text}</p>
          {undo && <Button onClick={() => void runUndo(undo)}>Undo</Button>}
        </div>
      )}
    </div>
  )
}
