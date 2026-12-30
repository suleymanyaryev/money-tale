import { cn } from '@/shared/lib/cn'
import { Spinner } from '@/shared/ui/spinner'
import { usePhotoImage } from '../hooks/use-photo-image'
import type { Scan } from '../stores/scan-queue'
import { Elapsed } from './elapsed'

const stateTexts: Record<Scan['state'], string> = {
  waiting: 'waiting',
  running: 'reading',
  ready: 'ready',
  open: 'shown',
  failed: 'failed',
}

interface RailPictureProps {
  scan: Scan
  isShown: boolean
}

export function RailPicture({ scan, isShown }: RailPictureProps) {
  const { files, state } = scan
  // The first photo of a long receipt has its top, with the shop.
  const { image } = usePhotoImage(files[0]!)
  return (
    <li
      aria-current={isShown || undefined}
      className={cn(
        'grid w-24 content-start gap-0.5 rounded-ui border p-1 text-[11px] leading-tight',
        state === 'failed' ? 'border-danger-edge bg-danger-soft' : 'border-edge',
        isShown && 'border-accent',
        isShown && state !== 'failed' && 'bg-tint',
      )}
    >
      <span className="relative block h-12 overflow-hidden rounded-sm bg-sunk">
        <img {...image} alt="" className={cn('w-full', state !== 'open' && 'opacity-50')} />
        {state === 'running' && (
          <span className="absolute inset-0 grid place-items-center">
            <Spinner />
          </span>
        )}
      </span>
      <b className="flex gap-1">
        <span className="truncate">{files[0]!.name}</span>
        {files.length > 1 && <span>+{files.length - 1}</span>}
      </b>
      <span className={state === 'failed' ? 'text-danger' : 'text-muted'}>
        {stateTexts[state]}
        {state === 'running' && (
          <>
            {' · '}
            <Elapsed key={scan.startedAt} since={scan.startedAt} />
          </>
        )}
      </span>
    </li>
  )
}
