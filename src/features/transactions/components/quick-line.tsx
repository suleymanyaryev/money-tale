import { useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { readQuickLine } from '../logic/quick-line'
import { setQuickLineText } from '../utils/add-pane-settings'
import { enterLine } from '../utils/enter-line'

interface QuickLineProps {
  categories: { id: string; name: string }[]
  wallets: { id: string; currency: CurrencyCode }[]
  date: string
  walletId: string
  initialText: string
}

export function QuickLine({ categories, wallets, date, walletId, initialText }: QuickLineProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(initialText)
  const [refusal, setRefusal] = useState<string>()

  useEffect(() => inputRef.current?.focus(), [])

  function change(next: string) {
    setText(next)
    void setQuickLineText(next)
    setRefusal(undefined)
  }

  async function enter() {
    const { draft, cannotSave } = readQuickLine({ text, categories, wallets, date, walletId })
    const refused = draft ? await enterLine(draft) : cannotSave
    if (refused) {
      setRefusal(refused)
    } else {
      change('')
    }
  }

  return (
    <div className="grid gap-2 border-t border-edge bg-sunk px-5 py-3">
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
  )
}
