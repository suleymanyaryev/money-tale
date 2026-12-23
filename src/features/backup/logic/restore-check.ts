import type { CurrencyCode } from '@/shared/money/currencies'

interface BackupSummary {
  /** An ISO time. */
  madeAt: string
  transactions: number
  /** Without the archived ones. */
  wallets: { id: string; name: string; balance: number; currency: CurrencyCode }[]
  lastTransaction: string | null
}

type Refusal = 'not-backup' | 'damaged' | 'newer'

export type RestoreCheck = { ok: true; summary: BackupSummary } | { ok: false; refusal: Refusal }
