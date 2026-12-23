import { Link } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { useCommandStore } from '@/shared/commands/commands'
import { sections } from './sections'

export function PhoneNav() {
  const openPalette = useCommandStore((state) => state.setPaletteOpen)
  return (
    <nav
      aria-label="Main"
      className="@container grid auto-cols-[minmax(auto,1fr)] grid-flow-col border-t border-edge pb-[env(safe-area-inset-bottom)]"
    >
      {sections.map(({ to, title, icon: Icon, exact }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: exact ?? true, includeSearch: false }}
          className="grid h-13 content-center justify-items-center gap-1 px-0.5 text-[10px] @min-[640px]:text-xs @max-[360px]:px-px @max-[360px]:tracking-tight aria-[current=page]:font-bold aria-[current=page]:shadow-[inset_0_3px_var(--color-action)]"
        >
          <Icon size={18} aria-hidden />
          {title}
        </Link>
      ))}
      <button
        type="button"
        onClick={() => openPalette(true)}
        className="grid h-13 content-center justify-items-center gap-1 px-0.5 text-[10px] @min-[640px]:text-xs @max-[360px]:px-px @max-[360px]:tracking-tight"
      >
        <Search size={18} aria-hidden />
        Commands
      </button>
    </nav>
  )
}
