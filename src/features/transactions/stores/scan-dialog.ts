import { create } from 'zustand'
import type { Top } from '../logic/top'

interface ListedPhotos {
  files: File[]
  /** How many files of the last drop or choice were no pictures. */
  leftOut: number
  top: Top
}

/** The dialog of "Scan a receipt": what is listed in it, or undefined while it is closed. */
export const useScanDialog = create<{ open: ListedPhotos | undefined }>(() => ({
  open: undefined,
}))
