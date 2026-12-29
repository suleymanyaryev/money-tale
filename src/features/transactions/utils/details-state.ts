import type { DetailField } from '../logic/details'
import type { TransferField } from '../logic/transfer-details'
import { useDetails } from '../stores/details'

/** The details pane is to hold the cursor, at the current field. */
export const holdDetailsCursor = () => useDetails.setState({ focus: true })

export const releaseDetailsCursor = () => useDetails.setState({ focus: false })

/** Ends the edit of a field too. */
export const leaveDetails = () => useDetails.setState({ editing: undefined, focus: false })

/** `text` is what the edited field starts with. */
export const editDetailsField = (text: string) => useDetails.setState({ editing: text })

export const makeFieldCurrent = (field: DetailField | TransferField) =>
  useDetails.setState({ field })
