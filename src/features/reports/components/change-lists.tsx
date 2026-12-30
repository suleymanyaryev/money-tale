import { useState, type KeyboardEvent } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { arrowRow } from '@/shared/panes/list-panes'
import { moveToPane, startPaneOnceShown } from '@/shared/panes/pane-moves'
import { comparisonWords } from '../logic/comparison-words'
import type { Report } from '../logic/report'
import { shownLines, type ShownLine } from '../logic/shown-lines'
import { useOpenParents } from '../stores/open-parents'
import { setParentOpen } from '../utils/set-parent-open'
import { ChangeList } from './change-list'

interface ChangeListsProps {
  /** Undefined until the read has answered. */
  report: Pick<Report, 'lines' | 'comparedTo'> | undefined
  currency: CurrencyCode
  /** The key of the line in the pane. */
  chosenKey: string | undefined
  onChoose: (key: string) => void
}

const rowId = (key: string) => `report-line-${key}`

/** The expense and the income categories, walked by the arrow keys as one list. */
export function ChangeLists({ report, currency, chosenKey, onChoose }: ChangeListsProps) {
  const open = useOpenParents((state) => state.open)
  // The rows stay, with no numbers, until the next month is read: they hold the keyboard and the
  // place that the page is scrolled to.
  const [last, setLast] = useState(report)
  if (report && report !== last) {
    setLast(report)
  }
  // The line the keyboard was on last.
  const [at, setAt] = useState<string>()
  const { lines, comparedTo } = report ?? last ?? {}
  if (!lines) {
    return null
  }

  const expense = shownLines(lines.expense, open)
  const income = shownLines(lines.income, open)
  const all = [...expense, ...income]
  // The two lists are one Tab stop.
  const isShown = (key: string | undefined) => all.some(({ line }) => line.key === key)
  const tabbableKey = [at, chosenKey].find((key) => isShown(key)) ?? all[0]?.line.key

  function moveTo(key: string) {
    setAt(key)
    document.querySelector<HTMLElement>(`#${CSS.escape(rowId(key))}`)?.focus()
  }

  function choose(key: string) {
    setAt(key)
    onChoose(key)
  }

  function onKeyDown(event: KeyboardEvent, shown: ShownLine) {
    const { line, parentKey, isOpen } = shown
    if (event.key === 'Enter') {
      event.preventDefault()
      if (line.key === chosenKey) {
        moveToPane(2)
      } else {
        startPaneOnceShown(2)
        choose(line.key)
      }
    } else if (isOpen === false && event.key === 'ArrowRight') {
      setParentOpen(line.key, true)
    } else if (isOpen && event.key === 'ArrowLeft') {
      setParentOpen(line.key, false)
    } else if (parentKey && event.key === 'ArrowLeft') {
      moveTo(parentKey)
      setParentOpen(parentKey, false)
    } else {
      const next = arrowRow(event, all, all.indexOf(shown))
      if (next) {
        moveTo(next.line.key)
      }
    }
  }

  const list = {
    words: comparedTo && comparisonWords(comparedTo),
    isAnswered: report !== undefined,
    currency,
    chosenKey,
    tabbableKey,
    rowId,
    onChoose: choose,
    onKeyDown,
    onToggle: ({ line, isOpen }: ShownLine) => {
      moveTo(line.key)
      setParentOpen(line.key, !isOpen)
    },
  }
  return (
    <div className="border-edge bg-sunk px-5 max-lg:border-t pt-4 pb-20 empty:hidden max-sm:px-3">
      <div className="mx-auto grid max-w-4xl gap-5">
        {expense.length > 0 && <ChangeList side="expense" lines={expense} {...list} />}
        {income.length > 0 && <ChangeList side="income" lines={income} {...list} />}
      </div>
    </div>
  )
}
