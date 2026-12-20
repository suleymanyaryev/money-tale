import { createFileRoute } from '@tanstack/react-router'
import { WalletsPage } from '@/features/wallets'

export const Route = createFileRoute('/wallets')({ component: WalletsPage })
