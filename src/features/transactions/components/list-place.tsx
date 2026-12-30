import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { Pane } from '@/shared/panes/pane'
import { useListCovered } from '../hooks/use-list-covered'
import type { Top } from '../logic/top'
import { useList } from '../stores/list'
import { shownScan, useScanQueue } from '../stores/scan-queue'
import { startList } from '../utils/open-search'
import { PhotoPane } from './photo-pane'

interface ListPlaceProps {
  /** False while something else shows in the place of the add pane. */
  adding: boolean
  /** Of the add pane, for a receipt that is scanned again. Undefined without an active wallet. */
  top: Top | undefined
  children: ReactNode
}

/** Pane 1: the list, or at the desktop width the photo of a scan, which takes the list off the page. */
export function ListPlace({ adding, top, children }: ListPlaceProps) {
  const listCovered = useListCovered()
  const paneOpen = useList((state) => state.paneOpen)
  const scan = useScanQueue(shownScan)
  if (listCovered && scan) {
    return <PhotoPane receiptId={scan.id} files={scan.files} top={top} />
  }
  return (
    <Pane
      number={1}
      name="list"
      // Below the desktop width pane 1 is the photo while the add pane is over the list.
      usable={!(scan && adding && paneOpen)}
      start={startList}
      className={cn('grid min-h-0', paneOpen && 'hidden lg:grid')}
    >
      {children}
    </Pane>
  )
}
