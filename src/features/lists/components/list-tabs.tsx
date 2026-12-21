import { Link } from '@tanstack/react-router'

/** Each tab is a link, so the tab is in the URL and Back works. */
export function ListTabs() {
  return (
    <nav
      aria-label="Lists"
      className="mt-3 flex rounded-ui border border-field bg-surface p-0.5 text-center"
    >
      <Link
        to="/lists/people"
        className="flex-1 rounded-md py-1 aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-on-accent"
      >
        People
      </Link>
    </nav>
  )
}
