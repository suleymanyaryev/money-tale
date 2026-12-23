import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Refusal } from '@/db/many-transactions'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { allMatching, highlighted, suggestionKey } from '@/shared/suggestions/suggestions'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { categoryByName, untypedCategories } from '../logic/category-by-name'
import { namesOf } from '../logic/filters'
import { matchCount } from '../logic/matches-total'
import { useSelection } from '../stores/selection'
import { changeSelection } from '../utils/change-selection'
import { deselect } from '../utils/select-rows'
import { RefusedChange } from './refused-change'

interface ChangeFormProps {
  /** The selected ones. */
  rows: { id: string; transferId: string | null }[]
  categories: { id: string; name: string; archived: number }[]
}

/** Gives all selected transactions one category. */
export function ChangeForm({ rows, categories }: ChangeFormProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [moved, setMoved] = useState<number>()
  const [refusals, setRefusals] = useState<Refusal[]>([])
  const [isBusy, setIsBusy] = useState(false)
  const changeAsked = useSelection((state) => state.changeAsked)
  const pickable = categories.filter(
    ({ id, archived }) => !archived && untypedCategories[id] === undefined,
  )
  const picked = categoryByName(pickable, text.trim())
  const suggestions = open ? allMatching(namesOf(pickable), text) : []
  const highlight = highlighted(suggestions, moved, text)
  const isUnknown = text.trim() !== '' && !picked && suggestions.length === 0
  const refusedNow = refusals.filter((refusal) => rows.some(({ id }) => id === refusal.id))

  useEffect(() => {
    // The form may be drawn only after it was asked for.
    if (!changeAsked) {
      return
    }
    inputRef.current!.focus()
    useSelection.setState({ changeAsked: false })
  }, [changeAsked])

  function write(next: string, isOpen: boolean) {
    setText(next)
    setOpen(isOpen)
    setMoved(undefined)
    setRefusals([])
  }

  function onKeyDown(event: KeyboardEvent) {
    const suggested = suggestionKey(event.key, suggestions, highlight)
    const best = highlight === undefined ? undefined : suggestions[highlight]
    if (suggested?.kind === 'move') {
      setMoved(suggested.to)
    } else if (suggested) {
      write(suggested.suggestion.name, false)
    } else if (best && event.key === 'Enter') {
      write(best.name, false)
    } else if (event.key === 'ArrowDown') {
      setOpen(true)
    } else if (open && event.key === 'Escape') {
      setOpen(false)
    } else {
      return
    }
    event.preventDefault()
  }

  async function change(categoryId: string) {
    setIsBusy(true)
    const refused = await changeSelection(
      rows.map(({ id }) => id),
      { categoryId },
    )
    setIsBusy(false)
    if (refused.length > 0) {
      setRefusals(refused)
    } else {
      write('', false)
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (picked) {
          void change(picked.id)
        }
      }}
      className="grid max-w-[420px] justify-items-start gap-2"
    >
      <div className="relative w-full">
        <TextField
          ref={inputRef}
          label="Category"
          error={isUnknown ? `No category “${text.trim()}”.` : undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={text}
          onChange={(event) => write(event.target.value, true)}
          // A phone has no ↓.
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
        />
        {suggestions.length > 0 && (
          <SuggestionPopover
            suggestions={suggestions}
            highlight={highlight}
            onPick={({ name }) => write(name, false)}
            className="absolute inset-x-0 top-full mt-1"
            keys="↑ ↓ choose · Enter or Tab takes · Esc closes"
          />
        )}
      </div>
      <Button primary type="submit" disabled={!picked || isBusy}>
        Change {matchCount(rows).toLocaleString('en-US')}
      </Button>
      {refusedNow.length > 0 && (
        <RefusedChange
          rows={rows}
          refusals={refusedNow}
          onDeselect={() => {
            inputRef.current!.focus()
            deselect(refusedNow.map(({ id }) => id))
          }}
        />
      )}
    </form>
  )
}
