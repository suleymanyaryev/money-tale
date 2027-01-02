import { create } from 'zustand'
import type { Top } from '../logic/top'

interface ChosenPhotos {
  files: File[]
  /** How many files of the last drop or choice were no pictures. */
  leftOut: number
  top: Top
}

/** The files listed in the dialog of "Scan a receipt", while it is open. */
export const useChosenPhotos = create<{ chosen: ChosenPhotos | undefined }>(() => ({
  chosen: undefined,
}))
