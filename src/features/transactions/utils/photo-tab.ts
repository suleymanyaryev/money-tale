import { useList } from '../stores/list'

/** Below the desktop width the photo of a scan and the rows are two tabs of one place. */
export const showRowsTab = () => useList.setState({ photoOpen: false })
export const showPhotoTab = () => useList.setState({ photoOpen: true })
