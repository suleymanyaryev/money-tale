import type { ReactNode, Ref } from 'react'
import { cn } from '@/shared/lib/cn'
import type { Suggestion } from '../logic/suggestions'
import { SuggestionRow } from './suggestion-row'

interface SuggestionPopoverProps {
  suggestions: Suggestion[]
  /** The one Enter takes. Missing when only "Create …" is offered and no arrow chose it. */
  highlight: number | undefined
  onPick: (suggestion: Suggestion) => void
  ref?: Ref<HTMLDivElement>
  /** Where it sits by its text field, always outside the flow so that nothing else moves. */
  className: string
  /** Under the suggestions, such as the item field of "Create product …". */
  children?: ReactNode
  keys?: string
}

export function SuggestionPopover({
  suggestions,
  highlight,
  onPick,
  ref,
  className,
  children,
  keys = '↑ ↓ choose · Enter or Tab takes · Tab creates · Esc closes',
}: SuggestionPopoverProps) {
  const groups = [...new Set(suggestions.map(({ group }) => group))]
  const rowsOf = (group: Suggestion['group']) =>
    suggestions.map(
      (suggestion, index) =>
        suggestion.group === group && (
          <SuggestionRow
            key={`${suggestion.create} ${suggestion.name}`}
            suggestion={suggestion}
            chosen={index === highlight}
            onPick={() => onPick(suggestion)}
          />
        ),
    )

  return (
    <div
      ref={ref}
      // Keeps the focus and the cursor in the text.
      onMouseDown={(event) => event.preventDefault()}
      className={cn(
        'z-50 flex max-h-[min(20rem,45dvh)] flex-col overflow-hidden rounded-xl border border-edge bg-surface text-left text-sm font-normal text-ink shadow-lg',
        className,
      )}
    >
      {suggestions.length > 0 && (
        <ul
          role="listbox"
          aria-label="Suggestions"
          // A list that scrolls must be reachable by keyboard. Tab never gets here, as it takes a suggestion.
          tabIndex={0}
          className="min-h-0 overflow-y-auto py-1"
        >
          {groups.map((group) =>
            group ? (
              <li key={group} role="group" aria-label={group}>
                <p
                  aria-hidden
                  className="px-3 pt-1 text-[11px] font-semibold tracking-wide text-muted uppercase"
                >
                  {group}
                </p>
                <ul role="presentation">{rowsOf(group)}</ul>
              </li>
            ) : (
              rowsOf(group)
            ),
          )}
        </ul>
      )}
      {children}
      <p className="border-t border-edge px-3 py-1 text-xs text-muted">{keys}</p>
    </div>
  )
}
