import { createRootRoute, Link, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/components/app-shell'
import { DatabaseGate } from '@/components/database-gate'

export const Route = createRootRoute({
  component: () => (
    <DatabaseGate>
      <AppShell>
        <Outlet />
      </AppShell>
    </DatabaseGate>
  ),
  notFoundComponent: () => (
    <div className="grid h-full place-content-center justify-items-center gap-2 p-6">
      <h1 className="text-lg font-bold">This page doesn’t exist</h1>
      <Link to="/" className="text-anchor underline">
        Go to Transactions
      </Link>
    </div>
  ),
})
