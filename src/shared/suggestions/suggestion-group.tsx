import { SuggestionRow } from './suggestion-row'
import type { Suggestion } from './suggestions'

interface SuggestionGroupProps {
  /** Missing for a list with no groups. */
  heading: Suggestion['group']
  suggestions: Suggestion[]
  /** The one Enter takes, which may be in another group. */
  chosen: Suggestion | undefined
  onPick: (suggestion: Suggestion) => void
}

export function SuggestionGroup({ heading, suggestions, chosen, onPick }: SuggestionGroupProps) {
  return (
    <ul role={heading ? 'group' : 'presentation'} aria-label={heading}>
      {heading && (
        <li
          aria-hidden
          className="px-3 pt-1 text-[11px] font-semibold tracking-wide text-muted uppercase"
        >
          {heading}
        </li>
      )}
      {suggestions.map((suggestion) => (
        <SuggestionRow
          key={`${suggestion.create} ${suggestion.id} ${suggestion.name}`}
          suggestion={suggestion}
          chosen={suggestion === chosen}
          onPick={() => onPick(suggestion)}
        />
      ))}
    </ul>
  )
}
