import { createFileRoute } from '@tanstack/react-router'
import { readSearch, TransactionsPage } from '@/features/transactions'

export const Route = createFileRoute('/')({
  validateSearch: readSearch,
  component: TransactionsPage,
})
