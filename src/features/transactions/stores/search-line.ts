import { create } from 'zustand'
import type { Filter } from '../logic/filters'

/** The search line over the list. Its filters are in the URL. */
export const useSearchLine = create<{
  /** What is typed and is not a filter yet. */
  draft: string
  /** Edited filters, until the URL has them. The router takes a moment, and the list must not wait. */
  pending: Filter[] | undefined
  /** The matches show in place of the month. */
  isOn: boolean
  /** The line is to hold the cursor. */
  focus: boolean
  /** The keyboard left the line for the list, which takes it once it has the matches. */
  toList: boolean
}>(() => ({ draft: '', pending: undefined, isOn: false, focus: false, toList: false }))
