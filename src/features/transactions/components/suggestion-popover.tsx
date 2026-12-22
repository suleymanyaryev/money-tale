import type { Ref } from 'react'
import { cn } from '@/shared/lib/cn'
import type { Suggestion } from '../logic/suggestions'

interface SuggestionPopoverProps {
  suggestions: Suggestion[]
  /** The one Enter takes. Missing when only "Create …" is offered and no arrow chose it. */
  highlight: number | undefined
  onPick: (suggestion: Suggestion) => void
  ref?: Ref<HTMLDivElement>
  /** Where it sits by its text field, always outside the flow so that nothing else moves. */
  className: string
}

const labelOf = ({ name, create }: Suggestion) => {
  const noun = create === 'unit' ? 'unit ' : ''
  return create ? `Create ${noun}“${name}”` : name
}

export function SuggestionPopover({
  suggestions,
  highlight,
  onPick,
  ref,
  className,
}: SuggestionPopoverProps) {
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
      <ul
        role="listbox"
        aria-label="Suggestions"
        // A list that scrolls must be reachable by keyboard. Tab never gets here, as it takes a suggestion.
        tabIndex={0}
        className="min-h-0 overflow-y-auto py-1"
      >
        {suggestions.map((suggestion, index) => (
          <li
            key={suggestion.create ? 'create' : suggestion.name}
            ref={
              index === highlight ? (row) => row?.scrollIntoView({ block: 'nearest' }) : undefined
            }
            role="option"
            aria-selected={index === highlight}
            onClick={() => onPick(suggestion)}
            className={cn(
              'flex cursor-pointer px-3 py-1',
              index === highlight
                ? 'bg-accent/15 shadow-[inset_3px_0_var(--color-action)]'
                : 'hover:bg-accent/10',
            )}
          >
            <span
              className={cn(
                'truncate',
                suggestion.create
                  ? 'rounded-ui border border-dashed border-field px-2'
                  : 'font-semibold',
              )}
            >
              {labelOf(suggestion)}
            </span>
          </li>
        ))}
      </ul>
      <p className="border-t border-edge px-3 py-1 text-xs text-muted">
        ↑ ↓ choose · Enter or Tab takes · Tab creates · Esc closes
      </p>
    </div>
  )
}
