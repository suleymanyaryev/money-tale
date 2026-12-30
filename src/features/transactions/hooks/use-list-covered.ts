import { useDesktop } from '@/shared/ui/use-desktop'
import { useScanQueue } from '../stores/scan-queue'

/** At the desktop width the photo of a scan stands in the place of the list. */
export function useListCovered() {
  const isDesktop = useDesktop()
  const hasPhoto = useScanQueue(({ queue }) => queue.length > 0)
  return isDesktop && hasPhoto
}
