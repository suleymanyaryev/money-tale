import { useRef, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { useChosenPhotos } from '../stores/chosen-photos'
import type { Top } from '../logic/top'
import { scanReceipts } from '../utils/run-scan'

/** Shows once several files are chosen. */
export function FilesDialog() {
  const chosen = useChosenPhotos((state) => state.chosen)
  return chosen && <ChosenFiles {...chosen} />
}

const close = () => useChosenPhotos.setState({ chosen: undefined })

function ChosenFiles({ files, top }: { files: File[]; top: Top }) {
  const [isLong, setIsLong] = useState(false)
  const scanRef = useRef<HTMLButtonElement>(null)
  function start() {
    close()
    void scanReceipts(isLong ? [files] : files.map((file) => [file]), top)
  }
  return (
    <Dialog
      title={`Scan ${files.length} files`}
      initialFocus={scanRef}
      onClose={close}
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button ref={scanRef} primary onClick={start}>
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
        <ol aria-label="Chosen files" className="grid gap-1">
          {files.map(({ name }, index) => (
            <li
              // eslint-disable-next-line @eslint-react/no-array-index-key -- The files never change places, and two may have one name.
              key={index}
              className="flex items-center gap-2 rounded-ui border border-edge bg-surface px-2 py-1.5"
            >
              <span className="w-18 shrink-0 text-xs text-muted">
                {isLong ? 'Photo' : 'Receipt'} {index + 1}
              </span>
              <b className="min-w-0 flex-1 wrap-anywhere">{name}</b>
            </li>
          ))}
        </ol>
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
        {/* For Enter in the checkbox. */}
        <button type="submit" hidden />
      </form>
    </Dialog>
  )
}
