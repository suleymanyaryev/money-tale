import { Dialog } from '@base-ui/react/dialog'
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Kbd } from '@/shared/ui/kbd'
import { cn } from '@/shared/lib/cn'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { usableCommands, useCommandStore, type Command } from './commands'

export function CommandPalette() {
  const open = useCommandStore((state) => state.paletteOpen)
  const setOpen = useCommandStore((state) => state.setPaletteOpen)
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Popup
          initialFocus={inputRef}
          className="fixed inset-x-4 top-[12vh] z-50 mx-auto max-w-lg overflow-hidden rounded-xl border border-field bg-page"
        >
          <Dialog.Title className="sr-only">Commands</Dialog.Title>
          <PaletteBody inputRef={inputRef} close={() => setOpen(false)} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function PaletteBody({
  inputRef,
  close,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>
  close: () => void
}) {
  const groups = useCommandStore((state) => state.groups)
  const [search, setSearch] = useState('')
  const [active, setActive] = useState(0)

  // The dialog focuses the field a moment later, which loses keys typed right after Cmd+K.
  useLayoutEffect(() => inputRef.current?.focus(), [inputRef])

  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const found = usableCommands(groups).filter(({ title }) =>
    words.every((word) => title.toLowerCase().includes(word)),
  )
  const current = Math.min(active, found.length - 1)

  const run = (command: Command) => {
    close()
    command.run()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || found.length === 0) {
      return
    }
    if (event.key === 'ArrowDown') {
      setActive((current + 1) % found.length)
    } else if (event.key === 'ArrowUp') {
      setActive((current - 1 + found.length) % found.length)
    } else if (event.key === 'Enter') {
      run(found[current]!)
    } else {
      return
    }
    event.preventDefault()
  }

  return (
    <>
      <input
        ref={inputRef}
        role="combobox"
        aria-label="Search commands"
        aria-expanded="true"
        aria-controls="palette-list"
        aria-activedescendant={found[current] && `command-${found[current].id}`}
        placeholder="Type a command"
        autoComplete="off"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value)
          setActive(0)
        }}
        onKeyDown={onKeyDown}
        className="h-12 w-full border-b border-edge bg-transparent px-4 text-base outline-none placeholder:text-muted"
      />
      <ScrollArea
        id="palette-list"
        role="listbox"
        aria-label="Commands"
        className="max-h-80 rounded-b-xl"
      >
        {found.map((command, index) => (
          <div
            key={command.id}
            id={`command-${command.id}`}
            role="option"
            aria-selected={index === current}
            ref={(node) => {
              if (index === current) {
                node?.scrollIntoView({ block: 'nearest' })
              }
            }}
            onClick={() => run(command)}
            className={cn(
              'flex min-h-11 cursor-pointer items-center justify-between px-4 hover:bg-tint lg:min-h-9',
              index === current && 'bg-tint shadow-[inset_3px_0_var(--color-action)]',
            )}
          >
            {command.title}
            {command.shortcut && <Kbd shortcut={command.shortcut} />}
          </div>
        ))}
      </ScrollArea>
      {found.length === 0 && (
        <p className="px-4 py-8 text-center text-muted">No command matches “{search}”.</p>
      )}
    </>
  )
}
