import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  useCommands,
  useCommandStore,
  useShortcutListener,
  type Command,
} from '@/shared/commands/commands'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { Button } from './button'
import { Dialog } from './dialog'

beforeEach(() => {
  // The store is one for all test files that Bun runs together.
  useCommandStore.setState({ groups: new Map(), armed: false, paletteOpen: false })
})
afterEach(cleanup)

const button = (name: string) => screen.getByRole('button', { name })
const focused = (element: HTMLElement) =>
  waitFor(() => expect(element.matches(':focus')).toBe(true))

it('is named and described, with its buttons in it', () => {
  render(
    <Dialog
      title="Leave?"
      description="Nothing is saved."
      footer={<Button>Stay</Button>}
      onClose={vi.fn()}
    >
      The body
    </Dialog>,
  )

  const dialog = screen.getByRole('dialog', { name: 'Leave?', description: 'Nothing is saved.' })
  expect(dialog.textContent).toBe('Leave?Nothing is saved.The bodyStay')
})

it('asks to be closed on Esc and on a click outside, and stays open until it is unmounted', async () => {
  const onClose = vi.fn()
  const user = userEvent.setup()
  render(
    <Dialog title="Leave?" footer={<Button>Stay</Button>} onClose={onClose}>
      The body
    </Dialog>,
  )
  await focused(button('Stay'))

  await user.keyboard('{Escape}')
  expect(onClose).toHaveBeenCalledTimes(1)
  await user.click(document.body)
  expect(onClose).toHaveBeenCalledTimes(2)
  expect(screen.getByRole('dialog')).toBeTruthy()
})

const act = vi.fn()
const commands: Command[] = [{ id: 'act', title: 'Act', shortcut: 'mod+s', run: act }]

function Behind({ open }: { open: boolean }) {
  useCommands(commands)
  useShortcutListener('/')
  return (
    open && (
      <Dialog title="Leave?" footer={<Button>Stay</Button>} onClose={vi.fn()}>
        The body
      </Dialog>
    )
  )
}

it('holds the shortcuts while it is mounted', async () => {
  const user = userEvent.setup()
  const { rerender } = render(<Behind open />)
  await focused(button('Stay'))

  await user.keyboard('{Meta>}s{/Meta}')
  expect(act).not.toHaveBeenCalled()

  rerender(<Behind open={false} />)
  await user.keyboard('{Meta>}s{/Meta}')
  expect(act).toHaveBeenCalledOnce()
})

/** A page of one pane, whose button opens the dialog. */
function Page({ toElsewhere }: { toElsewhere?: boolean }) {
  const [open, setOpen] = useState(false)
  const [kept, setKept] = useState(true)
  const inDialogRef = useRef<HTMLButtonElement>(null)
  const elsewhereRef = useRef<HTMLButtonElement>(null)
  return (
    <>
      <Panes entry={1}>
        <Pane number={1} start={(pane) => pane.querySelector('input')!.focus()}>
          <input aria-label="Start of the pane" />
          {kept && <Button onClick={() => setOpen(true)}>Open</Button>}
        </Pane>
      </Panes>
      <button ref={elsewhereRef} type="button">
        Elsewhere
      </button>
      {open && (
        <Dialog
          title="Leave?"
          initialFocus={inDialogRef}
          finalFocus={toElsewhere ? () => elsewhereRef.current : undefined}
          footer={
            <Button ref={inDialogRef} onClick={() => setOpen(false)}>
              Close
            </Button>
          }
          onClose={() => setOpen(false)}
        >
          <Button onClick={() => setKept(false)}>Remove the opener</Button>
        </Dialog>
      )}
    </>
  )
}

it('keeps Tab inside, also when a pane mounts it', async () => {
  const user = userEvent.setup()
  render(
    <Panes entry={1}>
      <Pane number={1} start={() => {}}>
        <button type="button">Of the pane</button>
        <Dialog title="Leave?" footer={<Button>Stay</Button>} onClose={vi.fn()}>
          <Button>In the body</Button>
        </Dialog>
      </Pane>
    </Panes>,
  )
  await focused(button('In the body'))
  await user.tab()
  await focused(button('Stay'))
  await user.tab()
  await focused(button('In the body'))
  await user.tab({ shift: true })
  await focused(button('Stay'))
})

it('starts at the given place, and gives the keyboard back to what opened it', async () => {
  const user = userEvent.setup()
  render(<Page />)
  await user.click(button('Open'))
  await focused(button('Close'))

  await user.keyboard('{Enter}')
  expect(screen.queryByRole('dialog')).toBeNull()
  await focused(button('Open'))
})

it('gives the keyboard to the pane once what opened it is gone', async () => {
  const user = userEvent.setup()
  render(<Page />)
  await user.click(button('Open'))
  await user.click(button('Remove the opener'))

  await user.keyboard('{Escape}')
  await focused(screen.getByRole('textbox', { name: 'Start of the pane' }))
})

it('gives the keyboard to a given place', async () => {
  const user = userEvent.setup()
  render(<Page toElsewhere />)
  await user.click(button('Open'))
  await focused(button('Close'))

  await user.keyboard('{Enter}')
  await focused(button('Elsewhere'))
})
