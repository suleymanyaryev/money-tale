import { cn } from '@/shared/lib/cn'
import type { PriceMark } from '../logic/three-prices'
import { markColors } from './mark-colors'

export function MarkDot({ mark }: { mark: PriceMark }) {
  return (
    <span
      aria-hidden
      className={cn('inline-block size-2 shrink-0 rounded-full', markColors[mark].dot)}
    />
  )
}
