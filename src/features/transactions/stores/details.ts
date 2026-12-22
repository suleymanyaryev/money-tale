import { create } from 'zustand'
import type { DetailField } from '../logic/details'
import type { TransferField } from '../logic/transfer-details'

/** The details pane: which field is current, and the text of the field being edited. */
export const useDetails = create<{
  /** By its name, as fields before it come and go. It may be one the transaction does not have. */
  field: DetailField | TransferField
  /** The text the edited field starts with. Undefined while no field is edited. */
  editing: string | undefined
  /** The pane is to hold the cursor, at the current field. */
  focus: boolean
}>(() => ({ field: 'item', editing: undefined, focus: false }))
