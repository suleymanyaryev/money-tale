import { Link } from '@tanstack/react-router'
import { listTabs } from '../utils/lists'

/** Each tab is a link, so the tab is in the URL and Back works. */
export function ListTabs() {
  return (
    <nav
      aria-label="Lists"
      className="mt-3 grid grid-cols-5 rounded-ui border border-field bg-surface p-0.5 text-center"
    >
      {listTabs.map(({ to, title }) => (
        <Link
          key={to}
          to={to}
          className="rounded-md py-1 aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-on-accent"
        >
          {title}
        </Link>
      ))}
    </nav>
  )
}
