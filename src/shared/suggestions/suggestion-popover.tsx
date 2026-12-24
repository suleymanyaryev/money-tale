import type { ReactNode, Ref } from 'react'
import { cn } from '@/shared/lib/cn'
import { ScrollArea } from '@/shared/ui/scroll-area'
import type { Suggestion } from './suggestions'
import { SuggestionGroup } from './suggestion-group'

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
  const chosen = highlight === undefined ? undefined : suggestions[highlight]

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
        <ScrollArea
          role="listbox"
          aria-label="Suggestions"
          // A list that scrolls must be reachable by keyboard. Tab never gets here, as it takes a suggestion.
          tabIndex={0}
          className="rounded-t-xl"
          contentClassName="py-1"
        >
          {groups.map((group) => (
            <SuggestionGroup
              key={group ?? ''}
              heading={group}
              suggestions={suggestions.filter((suggestion) => suggestion.group === group)}
              chosen={chosen}
              onPick={onPick}
            />
          ))}
        </ScrollArea>
      )}
      {children}
      <p className="border-t border-edge px-3 py-1 text-xs text-muted">{keys}</p>
    </div>
  )
}
