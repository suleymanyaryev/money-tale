import { createFileRoute } from '@tanstack/react-router'
import { readSearch, ReportsPage } from '@/features/reports'

export const Route = createFileRoute('/reports')({
  validateSearch: readSearch,
  component: ReportsPage,
})
