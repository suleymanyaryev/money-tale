import { createFileRoute } from '@tanstack/react-router'
import { PeoplePage } from '@/features/lists'

export const Route = createFileRoute('/lists/people')({
  // The Debts page links to a person.
  validateSearch: ({ person }): { person?: string } =>
    typeof person === 'string' ? { person } : {},
  component: PeoplePage,
})
