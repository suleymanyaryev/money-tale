import { Outlet } from '@tanstack/react-router'

/** The grid of the two panes, which the page of the open tab fills. */
export function ListsPage() {
  return (
    <div className="grid h-full grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
      <Outlet />
    </div>
  )
}
