import { ChevronDown, ChevronRight } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { signedWhole } from '@/shared/money/amount-text'
import { formatWhole } from '@/shared/money/money'
import { ListRow } from '@/shared/panes/list-row'
import { changeColor } from '../logic/change-color'
import { changeOf } from '../logic/compared'
import type { ShownLine } from '../logic/shown-lines'
import { ChangeBar } from './change-bar'
import { CategoryMark } from './category-mark'
import { changeColumns } from './change-columns'

interface ChangeRowProps {
  id: string
  shown: ShownLine
  /** False while the numbers are those of the month before, which are then left out. */
  isAnswered: boolean
  isCompared: boolean
  largest: number
  /** Before what the amount is set beside, such as "usual". */
  beside: string | undefined
  moreIs: 'good' | 'bad'
  currency: CurrencyCode
  chosen: boolean
  tabbable: boolean
  onChoose: () => void
  onKeyDown: (event: KeyboardEvent) => void
  onToggle: () => void
}

export function ChangeRow({
  id,
  shown: { line, parentKey, isOpen },
  isAnswered,
  isCompared,
  largest,
  beside,
  moreIs,
  currency,
  onToggle,
  ...row
}: ChangeRowProps) {
  const { name, icon, color, amount, before } = line
  const isChild = parentKey !== undefined
  const change = changeOf(line)
  const Arrow = isOpen ? ChevronDown : ChevronRight
  return (
    <li
      className={cn(
        'relative first:rounded-t-[inherit] last:rounded-b-[inherit]',
        !isChild && 'border-t border-edge first:border-0',
      )}
    >
      <ListRow
        id={id}
        expanded={isOpen}
        className={cn(
          changeColumns(isCompared),
          'gap-y-1',
          isChild ? 'py-1.5 text-[13px]' : 'py-2 font-semibold',
        )}
        {...row}
      >
        <span
          className={cn(
            'col-start-1 row-start-1 flex min-w-0 items-center gap-2',
            isChild && 'pl-5',
          )}
        >
          <CategoryMark icon={icon} color={color} size={isChild ? 20 : 24} />
          <span className="truncate">{name}</span>
        </span>
        <span
          className={cn(
            'col-start-1 row-start-2 min-h-2 @xl:col-start-2 @xl:row-start-1',
            isChild && 'ml-5 @xl:ml-0',
            !isCompared && 'col-span-2 @xl:col-span-1',
          )}
        >
          {isAnswered && <ChangeBar compared={line} largest={largest} moreIs={moreIs} />}
        </span>
        {isAnswered && (
          <>
            {' '}
            <span className="col-start-2 row-start-1 text-right tabular-nums @xl:col-start-3">
              {formatWhole(amount, currency)}
            </span>
          </>
        )}
        {isAnswered && before !== undefined && change && (
          <>
            {' '}
            <span className="col-span-2 col-start-2 row-start-2 text-right text-xs font-normal text-muted tabular-nums @xl:col-span-1 @xl:col-start-4 @xl:row-start-1 @xl:text-sm">
              <span className="@xl:sr-only">{beside} </span>
              {formatWhole(before, currency)}
            </span>{' '}
            <span
              className={cn(
                'col-start-3 row-start-1 text-right font-semibold tabular-nums @xl:col-start-5',
                changeColor(change, moreIs),
              )}
            >
              {signedWhole(change.by, currency)}
            </span>
          </>
        )}
      </ListRow>
      {isOpen !== undefined && (
        <button
          type="button"
          // The row opens and closes with the arrow keys.
          tabIndex={-1}
          aria-label={`${isOpen ? 'Close' : 'Open'} ${name}`}
          onClick={onToggle}
          className="absolute inset-y-0 left-0 grid w-8 place-content-center text-muted hover:text-ink"
        >
          <Arrow size={16} aria-hidden />
        </button>
      )}
    </li>
  )
}
