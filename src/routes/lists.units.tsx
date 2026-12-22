import { createFileRoute } from '@tanstack/react-router'
import { UnitsPage } from '@/features/lists'

export const Route = createFileRoute('/lists/units')({ component: UnitsPage })
