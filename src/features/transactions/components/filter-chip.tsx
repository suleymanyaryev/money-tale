import { X } from 'lucide-react'
import { leaveChip, onChipKey } from '../utils/chip-keys'

interface FilterChipProps {
  text: string
  onRemove: () => void
}

/** Stands inside `[data-chips]`, with the field that its keys go back to. */
export function FilterChip({ text, onRemove }: FilterChipProps) {
  return (
    <button
      type="button"
      data-chip
      tabIndex={-1}
      aria-label={`Remove ${text}`}
      onKeyDown={onChipKey}
      onClick={(event) => {
        leaveChip(event.currentTarget)
        onRemove()
      }}
      className="inline-flex max-w-full items-center gap-1 rounded-full border border-field bg-surface px-2 py-0.5 text-[13px] hover:bg-tint focus:border-accent focus:bg-accent focus:text-on-accent max-lg:min-h-8 max-lg:px-3"
    >
      <span className="truncate">{text}</span>
      <X size={12} aria-hidden className="shrink-0" />
    </button>
  )
}
