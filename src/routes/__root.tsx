import { createRootRoute, Link, Outlet } from '@tanstack/react-router'
import { AppShell } from '@/app/app-shell'
import { DatabaseGate } from '@/app/database-gate'
import { FirstStartGate } from '@/features/currencies'

export const Route = createRootRoute({
  component: () => (
    <DatabaseGate>
      <FirstStartGate>
        <AppShell>
          <Outlet />
        </AppShell>
      </FirstStartGate>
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
