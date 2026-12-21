import { createFileRoute } from '@tanstack/react-router'
import { EventsPage } from '@/features/lists'

export const Route = createFileRoute('/lists/events')({ component: EventsPage })
