import { createFileRoute } from '@tanstack/react-router'
import { PeoplePage } from '@/features/lists'

export const Route = createFileRoute('/lists/people')({ component: PeoplePage })
