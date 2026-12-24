import { Link } from '@tanstack/react-router'
import type { KeyboardEvent } from 'react'
import { useTabRow } from '../stores/tab-row'
import { listTabs, type List } from '../utils/lists'

/**
 * Each tab is a link, so the tab is in the URL and Back works. Only the open tab is a Tab stop,
 * and Left and Right open the tab beside it, as the radio buttons of Categories do.
 */
export function ListTabs({ open }: { open: List['to'] }) {
  const openNeighbour = (event: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step) {
      return
    }
    event.preventDefault()
    const links = event.currentTarget.querySelectorAll('a')
    const at = listTabs.findIndex(({ to }) => to === open)
    links[(at + step + links.length) % links.length]!.click()
  }

  return (
    <nav
      aria-label="Lists"
      onKeyDown={openNeighbour}
      className="mt-3 grid grid-cols-5 rounded-ui border border-field bg-surface p-0.5 text-center"
    >
      {listTabs.map(({ to, title }) => (
        <Link
          key={to}
          to={to}
          tabIndex={to === open ? 0 : -1}
          onClick={() => {
            if (to !== open) {
              useTabRow.setState({ opening: to })
            }
          }}
          className="rounded-md py-1 aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-on-accent"
        >
          {title}
        </Link>
      ))}
    </nav>
  )
}
