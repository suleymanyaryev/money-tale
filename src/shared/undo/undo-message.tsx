import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useCommands, type Command } from '@/shared/commands/commands'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { runAction, useUndoStore } from './undo-store'

const showFor = 6000

/** Mount once in the app shell. */
export function UndoMessage() {
  const message = useUndoStore((state) => state.message)
  const place = useUndoStore((state) => state.place)
  // Remembers which message has the focus, so that a later message does not inherit the pause.
  const [focused, setFocused] = useState<typeof message>()

  useEffect(() => {
    if (!message || focused === message) {
      return
    }
    const timer = setTimeout(() => useUndoStore.setState({ message: undefined }), showFor)
    return () => clearTimeout(timer)
  }, [message, focused])

  const action = message?.action
  const label = message?.label
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'undo',
        title: label ?? 'Undo',
        shortcut: 'prefix u',
        usable: action !== undefined,
        run: () => void runAction(action!),
      },
    ],
    [action, label],
  )
  useCommands(commands)

  const box = (
    <div role="status">
      {message && (
        <div
          className="mt-2 flex items-center gap-3 rounded-xl border border-field bg-surface p-3 shadow-lg"
          onFocus={() => setFocused(message)}
          onBlur={() => setFocused(undefined)}
        >
          <p className="min-w-0 flex-1">{message.text}</p>
          {action && (
            <Button onClick={() => void runAction(action)}>
              {label ?? 'Undo'} {label && <Kbd shortcut="prefix u" />}
            </Button>
          )}
        </div>
      )}
    </div>
  )
  return place ? createPortal(box, place) : box
}
