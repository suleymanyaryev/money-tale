import { createFileRoute } from '@tanstack/react-router'
import { ListsIndexPage } from '@/features/lists'

export const Route = createFileRoute('/lists/')({ component: ListsIndexPage })
