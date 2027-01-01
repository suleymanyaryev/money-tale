import { createFileRoute } from '@tanstack/react-router'
import { PricesPage, readSearch } from '@/features/prices'

export const Route = createFileRoute('/prices')({
  validateSearch: readSearch,
  component: PricesPage,
})
