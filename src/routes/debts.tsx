import { createFileRoute } from '@tanstack/react-router'
import { DebtsPage } from '@/features/debts'
import { chooseEntry } from '@/features/lists'

export const Route = createFileRoute('/debts')({
  component: () => <DebtsPage onOpenInPeople={chooseEntry} />,
})
