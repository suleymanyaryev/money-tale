import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { useDesktop } from '@/shared/ui/use-desktop'
import { useList } from '../stores/list'
import type { Top } from '../logic/top'
import { openProposal, readsReceipts, shownScan, useScanQueue } from '../stores/scan-queue'
import { showPhotoTab } from '../utils/photo-tab'
import { AddPane } from './add-pane'
import { PhotoPane } from './photo-pane'
import { PhotoTabs } from './photo-tabs'
import { ProposalPane } from './proposal-pane'
import { ReadingPane } from './reading-pane'

type AddPaneProps = ComponentProps<typeof AddPane>

interface EnteringPlaceProps extends Omit<AddPaneProps, keyof Top> {
  /** None without an active wallet. */
  top: Top | undefined
}

/** Below the desktop width it also has the photo of a scan, which has the place of the list above it. */
export function EnteringPlace({ adding, ...shared }: EnteringPlaceProps) {
  const scan = useScanQueue(shownScan)
  const isDesktop = useDesktop()
  const paneOpen = useList((state) => state.paneOpen)
  const photoOpen = useList((state) => state.photoOpen)
  const photoIsHere = !isDesktop && scan !== undefined
  // There are no rows yet, so the photo and the Stop button show together.
  const isReading = useScanQueue(readsReceipts)
  const showsPhoto = isReading || photoOpen
  const showsRows = !photoIsHere || isReading || !photoOpen
  const isInFront = adding && paneOpen
  return (
    <div className="flex h-full flex-col">
      {photoIsHere && !isReading && <PhotoTabs />}
      {photoIsHere && (
        <PhotoPane
          receiptId={scan.id}
          files={scan.files}
          top={shared.top}
          usable={isInFront && showsPhoto}
          open={isInFront ? showPhotoTab : undefined}
          className={showsPhoto ? 'flex-1' : 'hidden'}
        />
      )}
      {/* The rows stay mounted behind the photo, with what is typed in them. */}
      <div
        className={cn(
          'min-h-0',
          photoIsHere && isReading ? 'flex-none' : 'flex-1',
          !showsRows && 'hidden',
        )}
      >
        <Entering {...shared} adding={adding && showsRows} />
      </div>
    </div>
  )
}

function Entering({ top, receipt, text, ...shared }: EnteringPlaceProps) {
  const scan = useScanQueue(shownScan)
  const proposal = useScanQueue(openProposal)
  if (proposal) {
    // Another receipt starts with fields and a bar of its own.
    return <ProposalPane key={proposal.id} {...shared} proposal={proposal} />
  }
  if (scan && scan.state !== 'failed') {
    // The same for the next one that runs, so that the keyboard stays on Stop.
    return (
      <ReadingPane
        id={scan.id}
        startedAt={'startedAt' in scan ? scan.startedAt : undefined}
        adding={shared.adding}
      />
    )
  }
  return top ? (
    <AddPane {...shared} {...top} receipt={receipt} text={text} />
  ) : (
    <p className="grid h-full place-content-center text-muted">
      Add a wallet to enter transactions.
    </p>
  )
}
