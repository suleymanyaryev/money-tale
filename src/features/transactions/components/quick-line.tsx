import { useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { showMessage } from '@/shared/undo/undo-store'
import { dayHeading } from '../logic/days'
import { readQuickLine } from '../logic/quick-line'
import { useBatch } from '../stores/batch'
import { setQuickLineText } from '../utils/add-pane-settings'
import { enterLine } from '../utils/enter-line'
import { ReadsAs } from './reads-as'

interface QuickLineProps {
  categories: { id: string; name: string }[]
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  date: string
  walletId: string
  today: string
  initialText: string
}

const examples = [
  ['/taxi 20+15+20', 'Taxi, with the sum 55 stored'],
  ['12,5 ?', 'No category, marked to finish'],
  ['/taxi 8 date:12-18', 'On 18 December, not the day at the top'],
  ['$card 30 ; paid at the door', 'Wallet Card for this line, with a note'],
]

export function QuickLine({
  categories,
  wallets,
  date,
  walletId,
  today,
  initialText,
}: QuickLineProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(initialText)
  const [refusal, setRefusal] = useState<string>()
  const batchIsEmpty = useBatch((state) => state.ids.length === 0)
  const reading = readQuickLine({ text, categories, wallets, date, walletId, today })

  useEffect(() => inputRef.current?.focus(), [])

  function change(next: string) {
    setText(next)
    void setQuickLineText(next)
    setRefusal(undefined)
  }

  async function enter() {
    const { draft, cannotSave } = reading
    const refused = draft ? await enterLine(draft) : cannotSave
    if (refused) {
      setRefusal(refused)
      return
    }
    change('')
    if (draft && draft.date !== date) {
      showMessage(`Saved on ${dayHeading(draft.date)} ${draft.date.slice(0, 4)}.`)
    }
  }

  return (
    <div className="grid gap-2 border-t border-edge bg-sunk px-5 py-3">
      {batchIsEmpty && text === '' && (
        <ul aria-label="Example lines" className="grid gap-1 text-[13px]">
          {examples.map(([line, shows]) => (
            <li key={line} className="flex items-baseline gap-3">
              <code className="w-52 shrink-0 rounded-sm bg-tint px-1.5 py-0.5">{line}</code>
              <span className="text-muted">{shows}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid gap-2">
          <input
            ref={inputRef}
            aria-label="Quick line"
            placeholder="/taxi 20+15+20"
            autoComplete="off"
            value={text}
            onChange={(event) => {
              change(event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                void enter()
              } else if (event.key === 'Escape') {
                change('')
              }
            }}
            className="min-h-11 rounded-ui border border-field bg-surface px-3 text-[15px]"
          />
          <p
            role="status"
            className={cn('min-h-4 text-xs', refusal ? 'font-semibold text-danger' : 'text-muted')}
          >
            {refusal ? `Nothing saved. ${refusal}` : 'Enter saves the line · Esc clears it'}
          </p>
        </div>
        <ReadsAs text={text} reading={reading} wallets={wallets} categories={categories} />
      </div>
    </div>
  )
}
