import { Link } from '@tanstack/react-router'
import type { KeyboardEvent, MouseEvent } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { useTabRow } from '../stores/tab-row'
import { listTabs, type List } from '../utils/lists'

/**
 * Each tab is a link, so the tab is in the URL and Back works. Only the open tab is a Tab stop,
 * and Left and Right open the tab beside it, as the radio buttons of Categories do.
 */
export function ListTabs({ openTab }: { openTab: List['to'] }) {
  const openNeighbour = (event: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    // With Alt or Cmd the arrows are the browser's Back and Forward.
    if (!step || event.altKey || event.metaKey || event.ctrlKey) {
      return
    }
    event.preventDefault()
    const links = event.currentTarget.querySelectorAll('a')
    const at = listTabs.findIndex(({ to }) => to === openTab)
    // A click, so that the router opens the tab as it does for the mouse.
    links[(at + step + links.length) % links.length]!.click()
  }
  // A click with Cmd, Ctrl or Shift opens the tab in another window and leaves this one as it is.
  const keepKeyboardOnRow = (event: MouseEvent, to: string) => {
    if (to !== openTab && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
      useTabRow.setState({ opening: to })
    }
  }

  return (
    <nav
      aria-label="Lists"
      onKeyDown={openNeighbour}
      className="relative mt-3 grid grid-cols-5 rounded-ui border border-field bg-surface p-0.5 text-center"
    >
      {listTabs.map(({ to, title, commandId }) => (
        <Link
          key={to}
          to={to}
          tabIndex={to === openTab ? 0 : -1}
          onClick={(event) => keepKeyboardOnRow(event, to)}
          className="relative rounded-md py-1 aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-on-accent"
        >
          {title}
          <KeyPill command={commandId} place="top" />
        </Link>
      ))}
      <KeyPill command="previous-list" place="left" />
      <KeyPill command="next-list" place="right" />
    </nav>
  )
}
