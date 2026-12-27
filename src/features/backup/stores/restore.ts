import { create } from 'zustand'
import type { ProtectedBackup } from '@/shared/password/protected-backup'
import type { CheckedBackup } from '../logic/restore-check'

/** The chosen file that waits for an answer in the restore dialog. A protected one is not read yet. */
export const useRestore = create<{
  waiting:
    | { check: CheckedBackup; savesCopy: boolean }
    | { check?: undefined; protectedBackup: ProtectedBackup; savesCopy: boolean }
    | undefined
  restoring: boolean
}>(() => ({ waiting: undefined, restoring: false }))
