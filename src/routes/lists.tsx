import { createFileRoute } from '@tanstack/react-router'
import { ListsPage } from '@/features/lists'

export const Route = createFileRoute('/lists')({ component: ListsPage })
