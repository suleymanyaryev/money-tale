import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import type { Suggestion } from '@/shared/suggestions/suggestions'
import { useSuggestionField } from '@/shared/suggestions/use-suggestion-field'

interface ProductTargetProps {
  /** Such as "Move “Persil” to". */
  label: string
  noun: 'item' | 'product'
  suggestionsFor: (text: string) => Suggestion[]
  onPick: (name: string) => void
  /** Nothing is picked. */
  onCancel: () => void
  onLeave: () => void
}

export function ProductTarget({
  label,
  noun,
  suggestionsFor,
  onPick,
  onCancel,
  onLeave,
}: ProductTargetProps) {
  const { suggestions, highlight, refusal, setRefusal, inputProps } = useSuggestionField({
    suggestionsFor,
    onTake: (suggestion, text) => {
      if (suggestion) {
        onPick(suggestion.name)
      } else {
        setRefusal(text.trim() ? `No other ${noun} “${text.trim()}”.` : `Type the ${noun}.`)
      }
    },
    onCancel,
    onLeave,
  })

  return (
    <div className="relative grid gap-1 px-2 py-2">
      <label className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {label}
        <input
          {...inputProps}
          placeholder={noun}
          className="min-h-11 min-w-40 flex-1 rounded-ui border border-field bg-surface px-3 aria-invalid:border-danger lg:min-h-8"
        />
      </label>
      {refusal && (
        <p role="alert" className="text-sm text-danger">
          {refusal}
        </p>
      )}
      {suggestions.length > 0 && (
        <SuggestionPopover
          suggestions={suggestions}
          highlight={highlight}
          onPick={({ name }) => onPick(name)}
          className="absolute inset-x-2 top-full"
          keys="↑ ↓ choose · Enter or Tab takes · Esc goes back"
        />
      )}
    </div>
  )
}
