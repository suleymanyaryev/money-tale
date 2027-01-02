import { useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { useDesktop } from '@/shared/ui/use-desktop'
import { useDroppedFiles } from '../hooks/use-dropped-files'
import { useChosenPhotos } from '../stores/chosen-photos'
import type { Top } from '../logic/top'
import { addPhotos, choosePhotos, closeScanDialog, removePhoto } from '../utils/choose-photos'
import { scanReceipts } from '../utils/run-scan'

/** Where the photos of a scan are dropped or chosen. Nothing is scanned before "Scan". */
export function ScanDialog() {
  const chosen = useChosenPhotos((state) => state.chosen)
  return chosen && <ChosenPhotos {...chosen} />
}

interface ChosenPhotosProps {
  files: File[]
  leftOut: number
  top: Top
}

function ChosenPhotos({ files, leftOut, top }: ChosenPhotosProps) {
  const [isLong, setIsLong] = useState(false)
  const isOver = useDroppedFiles(addPhotos)
  const isDesktop = useDesktop()
  const chooseRef = useRef<HTMLButtonElement>(null)
  const scanRef = useRef<HTMLButtonElement>(null)
  const isEmpty = files.length === 0
  const several = files.length > 1

  // After a drop or a choice Enter scans, and after the last file is taken out it chooses again.
  useEffect(() => {
    ;(isEmpty ? chooseRef : scanRef).current?.focus()
  }, [isEmpty, files.length])

  function start() {
    if (isEmpty) {
      return
    }
    closeScanDialog()
    void scanReceipts(isLong ? [files] : files.map((file) => [file]), top)
  }
  return (
    <Dialog
      title="Scan a receipt"
      initialFocus={isEmpty ? chooseRef : scanRef}
      onClose={closeScanDialog}
      footer={
        <>
          <Button onClick={closeScanDialog}>Cancel</Button>
          <Button ref={scanRef} primary disabled={isEmpty} onClick={start}>
            Scan
          </Button>
        </>
      }
    >
      <form
        className="grid gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          start()
        }}
      >
        <div
          className={cn(
            'flex flex-wrap items-center justify-center gap-2 rounded-ui border border-dashed border-field px-3 py-4 text-sm text-muted',
            isOver && 'border-accent bg-tint',
          )}
        >
          {isDesktop && <span>Drop photos here, or</span>}
          <Button ref={chooseRef} onClick={choosePhotos}>
            Choose files
          </Button>
        </div>
        {leftOut > 0 && (
          <p role="status" className="text-xs text-danger">
            {leftOut === 1
              ? '1 file was left out: not a picture.'
              : `${leftOut} files were left out: not pictures.`}
          </p>
        )}
        {!isEmpty && (
          <ol aria-label="Chosen files" className="grid gap-1">
            {files.map(({ name }, index) => (
              <li
                // eslint-disable-next-line @eslint-react/no-array-index-key -- The files keep their order, and two may have one name.
                key={index}
                className="flex items-center gap-2 rounded-ui border border-edge bg-surface px-2 py-1.5"
              >
                <span className="w-18 shrink-0 text-xs text-muted">
                  {isLong && several ? 'Photo' : 'Receipt'} {index + 1}
                </span>
                <b className="min-w-0 flex-1 wrap-anywhere">{name}</b>
                <Button aria-label={`Remove ${name}`} onClick={() => removePhoto(index)}>
                  Remove
                </Button>
              </li>
            ))}
          </ol>
        )}
        {several && (
          <>
            <label className="flex min-h-11 items-center gap-2 lg:min-h-8">
              <input
                type="checkbox"
                className="size-4 accent-accent"
                checked={isLong}
                // WebKit gives a clicked checkbox no focus, and Enter and Escape need it in the form.
                onClick={(event) => event.currentTarget.focus()}
                onChange={(event) => setIsLong(event.target.checked)}
              />
              These are one long receipt
            </label>
            <p className="text-xs text-muted">
              {isLong
                ? `One receipt in ${files.length} photos, sent together in this order.`
                : `${files.length} receipts. Each is read on its own, and you check them one at a time.`}
            </p>
          </>
        )}
        {/* For Enter in the checkbox. */}
        <button type="submit" hidden />
      </form>
    </Dialog>
  )
}
