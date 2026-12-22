import { cn } from '@/shared/lib/cn'
import type { Suggestion } from '../logic/suggestions'

interface SuggestionListProps {
  suggestions: Suggestion[]
  /** The one Enter takes. Missing when only "Create …" is offered and no arrow chose it. */
  highlight: number | undefined
  onPick: (suggestion: Suggestion) => void
}

const labelOf = ({ name, create }: Suggestion) => {
  const noun = create === 'unit' ? 'unit ' : ''
  return create ? `Create ${noun}“${name}”` : name
}

export function SuggestionList({ suggestions, highlight, onPick }: SuggestionListProps) {
  return (
    <div>
      <p className="mb-1 text-xs text-muted">↑ ↓ choose · Enter or Tab takes · Tab creates</p>
      <ul role="listbox" aria-label="Suggestions" className="grid grid-cols-2 gap-1">
        {suggestions.map((suggestion, index) => (
          <li
            key={suggestion.create ? 'create' : suggestion.name}
            role="option"
            aria-selected={index === highlight}
            // Keeps the cursor in the quick line.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(suggestion)}
            className={cn(
              'cursor-pointer truncate rounded-ui border px-2 py-1',
              index === highlight
                ? 'border-accent bg-accent text-on-accent'
                : 'border-edge bg-surface',
              suggestion.create && 'border-dashed',
            )}
          >
            {labelOf(suggestion)}
          </li>
        ))}
      </ul>
    </div>
  )
}
