import { Dialog } from '@base-ui/react/dialog'
import { useRouterState } from '@tanstack/react-router'
import { useId, useRef, useState, type ReactNode } from 'react'
import {
  allCommands,
  useCommands,
  useCommandStore,
  useHoldShortcuts,
  type Command,
} from '@/shared/commands/commands'
import { giveKeyboardBack, usePaneStore } from '@/shared/panes/pane-moves'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { sections } from './sections'

const commands: Command[] = [
  {
    id: 'keyboard-shortcuts',
    title: 'Keyboard shortcuts',
    shortcut: 'prefix ?',
    group: 'General',
    run: () => useCommandStore.getState().setShortcutsOpen(true),
  },
]

/** Mount once in the app shell. */
export function ShortcutsDialog() {
  useCommands(commands)
  const open = useCommandStore((state) => state.shortcutsOpen)
  const setOpen = useCommandStore((state) => state.setShortcutsOpen)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <KeyListPopup close={() => setOpen(false)} />
      </Dialog.Portal>
    </Dialog.Root>
  )
}

interface Key {
  id: string
  title: string
  shortcut: Parameters<typeof Kbd>[0]['shortcut']
  group?: string
  panes?: readonly string[]
}

// The keys that are no command.
const openCommands: Key = {
  id: 'open-commands',
  title: 'Open commands',
  shortcut: 'mod+k',
  group: 'General',
}
const fieldKeys: Key[] = [
  {
    id: 'wallet-above',
    title: 'Choose the wallet above, in the list',
    shortcut: 'arrowup',
    group: 'General',
  },
  {
    id: 'wallet-below',
    title: 'Choose the wallet below, in the list',
    shortcut: 'arrowdown',
    group: 'General',
  },
  { id: 'save-form', title: 'Save the form', shortcut: 'enter', group: 'General' },
]

const headings = ['General', 'Navigation', ...sections.map(({ title }) => title)]

/** The headings under Transactions. A pane key stands under the heading of each of its panes. */
const subheadings: { title: string; pane?: string }[] = [
  { title: 'Page' },
  { title: 'List', pane: 'list' },
  { title: 'Search form', pane: 'advanced search' },
  { title: 'Selection', pane: 'selection' },
  { title: 'Details', pane: 'details' },
  { title: 'Add pane', pane: 'add' },
  { title: 'Quick line', pane: 'quick line' },
]

const toTop = <Item,>(items: Item[], isTop: (item: Item) => boolean) =>
  items.toSorted((a, b) => Number(isTop(b)) - Number(isTop(a)))

function KeyListPopup({ close }: { close: () => void }) {
  useHoldShortcuts()
  // The keyboard starts on the content, so the arrows scroll the list at once.
  const listRef = useRef<HTMLDivElement>(null)
  const groups = useCommandStore((state) => state.groups)
  const openPath = useRouterState({ select: (state) => state.location.pathname })
  // Both as they were when the dialog opened.
  const [activePane] = useState(() => usePaneStore.getState().activeName)
  const [openedFrom] = useState(() => document.activeElement)
  const openPage = sections.find(
    ({ to }) => openPath === to || openPath.startsWith(`${to}/`),
  )?.title

  // By hand: Base UI would give the keyboard to the first control of a part that holds it, and
  // to nothing after the palette, whose field is gone by the time the dialog closes.
  const giveBack = () => {
    if (
      openedFrom instanceof HTMLElement &&
      openedFrom !== document.body &&
      openedFrom.isConnected
    ) {
      openedFrom.focus()
    } else {
      giveKeyboardBack()
    }
    return false
  }

  // A command that a part of a page registers is also in the list of its feature.
  const byId = new Map(allCommands(groups).map((command) => [command.id, command]))
  const keys = [
    openCommands,
    ...[...byId.values()].filter((command): command is Command & Key => Boolean(command.shortcut)),
    ...fieldKeys,
  ]
  // The pages other than Transactions have panes of the same names.
  const shownSubheadings =
    openPage === 'Transactions'
      ? toTop(subheadings, ({ pane }) => pane === activePane)
      : subheadings

  return (
    <>
      <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
      <Dialog.Popup
        initialFocus={listRef}
        finalFocus={giveBack}
        className="fixed inset-x-4 top-[10dvh] z-50 mx-auto flex max-h-[80dvh] max-w-md flex-col overflow-hidden rounded-xl border border-field bg-page"
      >
        <ScrollArea>
          <div ref={listRef} tabIndex={-1} className="grid gap-5 p-4 outline-none">
            <div className="grid gap-1">
              <Dialog.Title className="text-lg font-bold">Keyboard shortcuts</Dialog.Title>
              <Dialog.Description className="text-sm text-muted [&_kbd]:text-ink">
                <Kbd shortcut="prefix" /> is the prefix: press it, then one key. While it waits, the
                keys show in the navigation and on the buttons.
              </Dialog.Description>
            </div>
            {toTop(headings, (heading) => heading === openPage).map((heading) => (
              <Headed key={heading} level="h3" title={heading}>
                {heading === 'Transactions' ? (
                  shownSubheadings.map(({ title, pane }) => (
                    <Headed key={title} level="h4" title={title}>
                      <Rows
                        keys={keys.filter(
                          ({ group, panes }) =>
                            // A key with no panes to tell it by, such as one with Alt, names its heading.
                            group === title ||
                            (group === heading && (pane ? panes?.includes(pane) : !panes)),
                        )}
                      />
                    </Headed>
                  ))
                ) : (
                  <Rows keys={keys.filter(({ group }) => group === heading)} />
                )}
              </Headed>
            ))}
          </div>
          <div className="sticky bottom-0 flex justify-end border-t border-edge bg-page p-3">
            <Button onClick={close}>Close</Button>
          </div>
        </ScrollArea>
      </Dialog.Popup>
    </>
  )
}

function Headed({
  level: Heading,
  title,
  children,
}: {
  level: 'h3' | 'h4'
  title: string
  children: ReactNode
}) {
  const titleId = useId()
  return (
    <div role="group" aria-labelledby={titleId} className="grid gap-2">
      <Heading
        id={titleId}
        className={Heading === 'h3' ? 'font-bold' : 'text-xs font-semibold text-muted'}
      >
        {title}
      </Heading>
      {children}
    </div>
  )
}

function Rows({ keys }: { keys: Key[] }) {
  return (
    <dl>
      {keys.map(({ id, title, shortcut }) => (
        <div
          key={id}
          className="flex items-center justify-between gap-4 border-b border-edge py-1.5"
        >
          <dt className="min-w-0">{title}</dt>
          <dd>
            <Kbd shortcut={shortcut} />
          </dd>
        </div>
      ))}
    </dl>
  )
}
