import { createFileRoute } from '@tanstack/react-router'
import { TagsPage } from '@/features/lists'

export const Route = createFileRoute('/lists/tags')({ component: TagsPage })
