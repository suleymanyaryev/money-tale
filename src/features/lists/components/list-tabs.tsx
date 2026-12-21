import { Link } from '@tanstack/react-router'

const tabs = [
  { to: '/lists/people', title: 'People' },
  { to: '/lists/events', title: 'Events' },
  { to: '/lists/tags', title: 'Tags' },
  { to: '/lists/shops', title: 'Shops' },
] as const

/** Each tab is a link, so the tab is in the URL and Back works. */
export function ListTabs() {
  return (
    <nav
      aria-label="Lists"
      className="mt-3 grid grid-cols-4 rounded-ui border border-field bg-surface p-0.5 text-center"
    >
      {tabs.map(({ to, title }) => (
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
