import { Outlet } from '@tanstack/react-router'
import { cn } from '@/shared/lib/cn'
import { ListTabs } from '../components/list-tabs'
import { useChosenEntry } from '../stores/chosen-entry'

/**
 * Draws the title and the tabs above the left column. The page of the open tab puts its list under
 * them and its pane to the right, in this grid.
 */
export function ListsPage() {
  const entryChosen = useChosenEntry((state) => state.chosen !== undefined)

  return (
    <div className="grid h-full grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
      {/* On a phone the pane takes the whole screen, with its own Back button. */}
      <header
        className={cn(
          'border-edge bg-sunk px-3.5 pt-3.5 pb-2 lg:col-start-1 lg:row-start-1 lg:block lg:border-r',
          entryChosen && 'hidden',
        )}
      >
        <h1 className="text-xl font-bold">Lists</h1>
        <ListTabs />
      </header>
      <Outlet />
    </div>
  )
}
