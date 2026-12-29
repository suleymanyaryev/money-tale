import { create } from 'zustand'
import type { ProtectedBackup } from '@/shared/password/protected-backup'
import type { CheckedBackup } from '../logic/restore-check'

/** A chosen file, as the restore dialog takes it. A protected one is not read yet. */
export type WaitingBackup =
  | { check: CheckedBackup; savesCopy: boolean }
  | { check?: undefined; protectedBackup: ProtectedBackup; savesCopy: boolean }

/** The chosen file that waits for an answer in the restore dialog. */
export const useRestore = create<{
  waiting: WaitingBackup | undefined
  restoring: boolean
}>(() => ({ waiting: undefined, restoring: false }))
