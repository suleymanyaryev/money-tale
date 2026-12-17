import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Transactions })

function Transactions() {
  return (
    <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
      <section className="overflow-auto border-edge bg-sunk p-3.5 lg:border-r">
        <h1 className="text-xl font-bold">Transactions</h1>
        <div className="mt-3 rounded-xl border border-edge bg-surface px-4 py-10 text-center">
          <p className="font-semibold">No transactions yet</p>
          <p className="mt-1 text-muted">Wallets and categories come first, then transactions.</p>
        </div>
      </section>
      <section aria-label="Details" className="hidden place-content-center p-6 text-muted lg:grid">
        Select a transaction to see its details.
      </section>
    </div>
  )
}
