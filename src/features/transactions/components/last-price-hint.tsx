interface LastPriceHintProps {
  /** The line with the cursor, whose width the hint starts after. */
  typed: string
  /** How many lines are above that one. */
  linesAbove: number
  /** How far the quick line is scrolled, in pixels. */
  scrolled: number
  text: string
  /** The proposed amount, as Tab writes it. */
  proposal: string | undefined
  onTake: () => void
}

/** Lies over the quick line with the same padding and line height, so it takes no space of its own. */
export function LastPriceHint({
  typed,
  linesAbove,
  scrolled,
  text,
  proposal,
  onTake,
}: LastPriceHintProps) {
  return (
    <div className="pointer-events-none absolute inset-px overflow-hidden px-3 py-[9px] leading-6">
      <div
        className="flex text-[13px] text-muted"
        style={{ marginTop: `calc(${linesAbove * 1.5}rem - ${scrolled}px)` }}
      >
        <span aria-hidden className="invisible shrink-0 text-[15px] whitespace-pre">
          {typed}
        </span>
        <div className="ml-auto flex min-w-0 gap-2 pl-4">
          {proposal && (
            <button
              type="button"
              tabIndex={-1}
              // A click keeps the cursor in the text.
              onMouseDown={(event) => event.preventDefault()}
              onClick={onTake}
              className="pointer-events-auto shrink-0 rounded-sm border border-edge bg-tint px-1.5 leading-[22px] text-ink"
            >
              <kbd className="text-xs">Tab</kbd> <b className="tabular-nums">{proposal}</b>
            </button>
          )}
          <span className="truncate">{text}</span>
        </div>
      </div>
    </div>
  )
}
