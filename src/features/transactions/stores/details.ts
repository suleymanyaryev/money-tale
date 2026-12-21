import { create } from 'zustand'

/** The details pane: which field is current, and the text of the field being edited. */
export const useDetails = create<{
  at: number
  /** The text the edited field starts with. Undefined while no field is edited. */
  editing: string | undefined
}>(() => ({ at: 0, editing: undefined }))
