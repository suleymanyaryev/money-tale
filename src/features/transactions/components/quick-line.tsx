import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { showMessage } from '@/shared/undo/undo-store'
import { dayHeading } from '../logic/days'
import { readQuickLine } from '../logic/quick-line'
import {
  highlighted,
  suggestionKey,
  suggestionsFor,
  takenText,
  type Suggestion,
} from '../logic/suggestions'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { setQuickLineText } from '../utils/add-pane-settings'
import { createName } from '../utils/create-name'
import { enterLine } from '../utils/enter-line'
import { focusList } from '../utils/focus-list'
import { selectLastRow } from '../utils/grid-selection'
import { ReadsAs } from './reads-as'
import { SuggestionList } from './suggestion-list'

interface QuickLineProps {
  categories: { id: string; name: string }[]
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  items: { id: string; name: string }[]
  people: { id: string; name: string }[]
  events: { id: string; name: string }[]
  shops: { id: string; name: string }[]
  tags: { id: string; name: string }[]
  lastCategories: Record<string, string>
  date: string
  walletId: string
  today: string
  initialText: string
}

const examples = [
  ['potato 11.64', 'Item and amount'],
  ['/taxi 20+15+20', 'Taxi, with the sum 55 stored'],
  ['$card 30 ; paid at the door', 'Wallet Card for this line, with a note'],
  ['bread 6 ? date:12-17', 'To finish, on another day'],
  ['@wife chocolate 20', 'For the person Wife'],
  ['#home-ag paint 85', 'Tagged home-ag'],
]

export function QuickLine({
  categories,
  wallets,
  items,
  people,
  events,
  shops,
  tags,
  lastCategories,
  date,
  walletId,
  today,
  initialText,
}: QuickLineProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(initialText)
  const [refusal, setRefusal] = useState<string>()
  // Where the arrows put the choice among the suggestions, until the text changes.
  const [moved, setMoved] = useState<number>()
  const batchIsEmpty = useBatch((state) => state.ids.length === 0)
  const reading = readQuickLine({
    text,
    categories,
    wallets,
    items,
    people,
    events,
    shops,
    tags,
    lastCategories,
    date,
    walletId,
    today,
  })
  const { typing } = reading
  const suggestions = typing
    ? suggestionsFor(typing.list, typing.text, {
        items,
        categories,
        wallets,
        people,
        tags,
        events,
        shops,
      })
    : []
  const highlight = highlighted(suggestions, moved)

  const hint =
    text === ''
      ? 'Esc on an empty line goes to the list · ↑ the last row'
      : 'Enter saves the line · Esc clears it'
  useEffect(() => inputRef.current?.focus(), [])

  function change(next: string) {
    setText(next)
    void setQuickLineText(next)
    setRefusal(undefined)
    setMoved(undefined)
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

  async function take(suggestion: Suggestion) {
    const created = suggestion.create
      ? await createName(
          typing!.list as 'item' | 'person' | 'tag' | 'event' | 'shop',
          suggestion.name,
        )
      : undefined
    if (created && 'refusal' in created) {
      setRefusal(created.refusal)
      return
    }
    change(`${text.slice(0, typing!.start)}${takenText(typing!.list, suggestion.name)} `)
    inputRef.current?.focus()
  }

  function escape() {
    if (text === '') {
      focusList()
    } else {
      change('')
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    const suggested = suggestionKey(event.key, suggestions, highlight)
    if (suggested?.kind === 'move') {
      event.preventDefault()
      setMoved(suggested.to)
    } else if (suggested?.kind === 'take') {
      event.preventDefault()
      void take(suggested.suggestion)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const chosen = highlight === undefined ? undefined : suggestions[highlight]
      const equalsTyped = chosen?.name.toLowerCase() === typing?.text.trim().toLowerCase()
      if (chosen && (!equalsTyped || chosen.create)) {
        void take(chosen)
      } else {
        void enter()
      }
    } else if (text === '' && event.key === 'ArrowUp') {
      event.preventDefault()
      selectLastRow()
    } else if (event.key === 'Escape') {
      escape()
    }
  }

  return (
    <div className="grid gap-2 border-t border-edge bg-sunk px-5 py-3">
      {suggestions.length > 0 && (
        <SuggestionList
          suggestions={suggestions}
          highlight={highlight}
          onPick={(suggestion) => void take(suggestion)}
        />
      )}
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
            onKeyDown={onKeyDown}
            onFocus={() => useGrid.setState({ selected: undefined, editing: undefined })}
            className="min-h-11 rounded-ui border border-field bg-surface px-3 text-[15px]"
          />
          <p
            role="status"
            className={cn('min-h-4 text-xs', refusal ? 'font-semibold text-danger' : 'text-muted')}
          >
            {refusal ? `Nothing saved. ${refusal}` : hint}
          </p>
        </div>
        <ReadsAs
          text={text}
          reading={reading}
          wallets={wallets}
          categories={categories}
          items={items}
          people={people}
          events={events}
          shops={shops}
          tags={tags}
        />
      </div>
    </div>
  )
}
