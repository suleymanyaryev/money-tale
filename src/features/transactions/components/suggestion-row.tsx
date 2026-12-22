import { cn } from '@/shared/lib/cn'
import type { Suggestion } from '../logic/suggestions'

interface SuggestionRowProps {
  suggestion: Suggestion
  /** The one Enter takes. */
  chosen: boolean
  onPick: () => void
}

const labelOf = ({ name, create }: Suggestion) => {
  switch (create) {
    case undefined: {
      return name
    }
    case 'item':
    case 'unit': {
      return `Create ${create} “${name}”`
    }
    case 'product': {
      return `Create product “${name}” of …`
    }
    default: {
      return `Create “${name}”`
    }
  }
}

export function SuggestionRow({ suggestion, chosen, onPick }: SuggestionRowProps) {
  const { create, of, usual } = suggestion
  return (
    <li
      ref={chosen ? (row) => row?.scrollIntoView({ block: 'nearest' }) : undefined}
      role="option"
      aria-selected={chosen}
      onClick={onPick}
      className={cn(
        'flex cursor-pointer items-baseline gap-3 px-3 py-1',
        chosen ? 'bg-accent/15 shadow-[inset_3px_0_var(--color-action)]' : 'hover:bg-accent/10',
      )}
    >
      <span
        className={cn(
          'truncate',
          create ? 'rounded-ui border border-dashed border-field px-2' : 'font-semibold',
        )}
      >
        {labelOf(suggestion)}
      </span>
      {of && <span className="truncate text-muted"> {of}</span>}
      {usual && <span className="ml-auto shrink-0 text-muted"> {usual}</span>}
    </li>
  )
}
