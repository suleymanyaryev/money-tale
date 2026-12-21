import { createFileRoute } from '@tanstack/react-router'
import { ShopsPage } from '@/features/lists'

export const Route = createFileRoute('/lists/shops')({ component: ShopsPage })
