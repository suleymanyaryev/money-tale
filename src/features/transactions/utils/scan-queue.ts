import { useList } from '../stores/list'
import { useScanQueue, type Scan } from '../stores/scan-queue'
import { closeScanDialog } from './choose-photos'

/** In its place in the queue. Does nothing when it was taken out meanwhile. */
export const putScan = (scan: Scan) =>
  useScanQueue.setState(({ queue }) => ({
    queue: queue.map((one) => (one.id === scan.id ? scan : one)),
  }))

/** Its photo goes with it. After the last one the list shows the month it was left at. */
export function removeScan(id: string) {
  keep(useScanQueue.getState().queue.filter((scan) => scan.id !== id))
}

/** The whole queue, which ends every request, and the photos that were only listed. */
export function dropScans() {
  closeScanDialog()
  keep([])
}

function keep(queue: Scan[]) {
  useScanQueue.setState({ queue })
  const { placeBeforeScan } = useList.getState()
  if (placeBeforeScan && queue.length === 0) {
    useList.setState({ month: placeBeforeScan.month })
  }
}
