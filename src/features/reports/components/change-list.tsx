import type { KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { moreIsOn } from '../logic/change-color'
import type { comparisonWords } from '../logic/comparison-words'
import type { ShownLine } from '../logic/shown-lines'
import type { Side } from '../logic/side-of'
import { changeColumns } from './change-columns'
import { ChangeRow } from './change-row'

interface ChangeListProps {
  side: Side
  lines: ShownLine[]
  /** False while the numbers are those of the month before, which are then left out. */
  isAnswered: boolean
  /** Of what the amounts are set beside, and undefined where that is nothing. */
  words: ReturnType<typeof comparisonWords> | undefined
  currency: CurrencyCode
  chosenKey: string | undefined
  /** The key of the one line that Tab goes to. */
  tabbableKey: string | undefined
  rowId: (key: string) => string
  onChoose: (key: string) => void
  onKeyDown: (event: KeyboardEvent, line: ShownLine) => void
  onToggle: (line: ShownLine) => void
}

const headings = {
  expense: { id: 'what-changed', title: 'What changed' },
  income: { id: 'what-changed-income', title: 'Income' },
}

export function ChangeList({
  side,
  lines,
  isAnswered,
  words,
  chosenKey,
  tabbableKey,
  rowId,
  onChoose,
  onKeyDown,
  onToggle,
  ...row
}: ChangeListProps) {
  const { id, title } = headings[side]
  const isCompared = lines.some(({ line }) => line.before !== undefined)
  const largest = Math.max(...lines.map(({ line }) => line.amount))
  return (
    <section className="@container">
      <div className={cn(changeColumns(isCompared), 'mb-1.5 items-baseline text-xs text-muted')}>
        <div className="col-span-full -ml-8 flex flex-wrap items-baseline gap-x-2 pl-1 @xl:col-span-2 @xl:-ml-9">
          <h2 id={id} className="text-sm font-bold text-ink">
            {title}
          </h2>
          {/* Up to when they are compared, once, above the first list. */}
          {isAnswered && side === 'expense' && words?.note && <p>{words.note}</p>}
        </div>
        <span aria-hidden className="hidden text-right @xl:block">
          Amount
        </span>
        {isCompared && (
          <>
            <span aria-hidden className="hidden text-right @xl:block">
              {words?.title}
            </span>
            <span aria-hidden className="hidden text-right @xl:block">
              Change
            </span>
          </>
        )}
      </div>
      <ul aria-labelledby={id} className="rounded-xl border border-edge bg-surface">
        {lines.map((shown) => {
          const { key } = shown.line
          return (
            <ChangeRow
              key={key}
              id={rowId(key)}
              shown={shown}
              isAnswered={isAnswered}
              isCompared={isCompared}
              largest={largest}
              beside={words?.beside}
              chosen={key === chosenKey}
              tabbable={key === tabbableKey}
              onChoose={() => onChoose(key)}
              onKeyDown={(event) => onKeyDown(event, shown)}
              onToggle={() => onToggle(shown)}
              moreIs={moreIsOn(side)}
              {...row}
            />
          )
        })}
      </ul>
    </section>
  )
}
