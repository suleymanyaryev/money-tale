import type { Ref } from 'react'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { allMatching } from '@/shared/suggestions/suggestions'
import { TextField } from '@/shared/ui/text-field'
import { useNameField } from '../hooks/use-name-field'

interface ManyNameProps {
  label: string
  /** What a name is of, as in "No category …". */
  noun: string
  names: { id: string; name: string }[]
  text: string
  /** The text says which name is meant. */
  isRead: boolean
  /** Why it says none, when there is more to tell than that the name is not there. */
  reason?: string
  /** With the id of a name that was picked. */
  onText: (text: string, pickedId?: string) => void
  ref: Ref<HTMLInputElement>
}

export function ManyName({ label, noun, names, text, isRead, reason, onText, ref }: ManyNameProps) {
  const { suggestions, highlight, open, openAnew, close, take, onKeyDown } = useNameField({
    names,
    text,
    onTake: ({ id, name }) => onText(name, id),
  })
  const typed = text.trim()
  const isUnclear = typed !== '' && !isRead && suggestions.length === 0
  const unclear =
    allMatching(names, text).length > 0
      ? `Pick the ${noun} from the list.`
      : `No ${noun} “${typed}”.`

  return (
    <div className="relative">
      <TextField
        ref={ref}
        label={label}
        error={isUnclear ? (reason ?? unclear) : undefined}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={text}
        onChange={(event) => {
          onText(event.target.value)
          openAnew()
        }}
        // A phone has no ↓.
        onClick={open}
        onKeyDown={onKeyDown}
        onBlur={close}
      />
      {suggestions.length > 0 && (
        <SuggestionPopover
          suggestions={suggestions}
          highlight={highlight}
          onPick={take}
          className="absolute inset-x-0 top-full mt-1"
          keys="↑ ↓ choose · Enter or Tab takes · Esc closes"
        />
      )}
    </div>
  )
}
