import { create } from 'zustand'

/** The details pane: which field is current, and the text of the field being edited. */
export const useDetails = create<{
  at: number
  /** The text the edited field starts with. Undefined while no field is edited. */
  editing: string | undefined
  /** The pane is to hold the cursor, at the current field. */
  focus: boolean
}>(() => ({ at: 0, editing: undefined, focus: false }))
