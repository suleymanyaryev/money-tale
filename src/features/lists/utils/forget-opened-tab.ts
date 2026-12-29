import { useTabRow } from '../stores/tab-row'

/** The keyboard no longer goes back to the tab row. */
export const forgetOpenedTab = () => useTabRow.setState({ opening: undefined })
