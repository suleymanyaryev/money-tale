import { create } from 'zustand'
import type { CheckedBackup } from '../logic/restore-check'

/** The chosen file that waits for an answer in the restore dialog. */
export const useRestore = create<{
  waiting: { check: CheckedBackup; savesCopy: boolean } | undefined
  restoring: boolean
}>(() => ({ waiting: undefined, restoring: false }))
