import { createRootRoute, Link, Outlet, useNavigate } from '@tanstack/react-router'
import { AppShell } from '@/app/app-shell'
import { DatabaseGate } from '@/app/database-gate'
import { AutomaticBackup } from '@/features/backup'
import { FirstStartGate } from '@/features/currencies'

function Root() {
  const navigate = useNavigate()
  return (
    <DatabaseGate>
      <AutomaticBackup />
      <FirstStartGate onStarted={() => void navigate({ to: '/wallets' })}>
        <AppShell>
          <Outlet />
        </AppShell>
      </FirstStartGate>
    </DatabaseGate>
  )
}

export const Route = createRootRoute({
  component: Root,
  notFoundComponent: () => (
    <div className="grid h-full place-content-center justify-items-center gap-2 p-6">
      <h1 className="text-lg font-bold">This page doesn’t exist</h1>
      <Link to="/" className="text-anchor underline">
        Go to Transactions
      </Link>
    </div>
  ),
})
