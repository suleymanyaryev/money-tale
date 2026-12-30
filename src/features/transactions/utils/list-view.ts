import { shiftMonth } from '@/shared/date/calendar-date'
import { useList } from '../stores/list'

/** The month of what is being added, and no longer one browsed to or left for a scan. */
export const showCurrentMonth = () =>
  useList.setState({ month: undefined, placeBeforeScan: undefined })

/** The same for a proposal, which leaves the place of the list as it is until it is accepted. */
export const showProposalMonth = () => useList.setState({ month: undefined })

/** `shown` is the month in the list while the user has not browsed to another. */
export const browseMonth = (by: number, shown: string) =>
  useList.setState(({ month = shown }) => ({ month: shiftMonth(month, by) }))

export const closeSearchForm = () => useList.setState({ searchFormOpen: false })

/** On a phone the pane is over the list. */
export const closePhonePane = () => useList.setState({ paneOpen: false })

/** Of the advanced search, and on a phone of the pane, whatever it shows. */
export const uncoverList = () => useList.setState({ searchFormOpen: false, paneOpen: false })
