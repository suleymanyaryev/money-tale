import { useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { readQuickLine } from '../logic/quick-line'
import { enterLine } from '../utils/enter-line'

interface QuickLineProps {
  categories: { id: string; name: string }[]
  wallets: { id: string; currency: CurrencyCode }[]
  date: string
  walletId: string
}

export function QuickLine({ categories, wallets, date, walletId }: QuickLineProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [refusal, setRefusal] = useState<string>()

  useEffect(() => inputRef.current?.focus(), [])

  async function enter() {
    const { draft, cannotSave } = readQuickLine({ text, categories, wallets, date, walletId })
    const refused = draft ? await enterLine(draft) : cannotSave
    setRefusal(refused)
    if (!refused) {
      setText('')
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
          setText(event.target.value)
          setRefusal(undefined)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            void enter()
          } else if (event.key === 'Escape') {
            setText('')
            setRefusal(undefined)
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
