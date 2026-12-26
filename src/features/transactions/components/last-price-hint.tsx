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

/** Lies over the quick line with the same edge, padding and line height, so it takes no space of its own. */
export function LastPriceHint({
  typed,
  linesAbove,
  scrolled,
  text,
  proposal,
  onTake,
}: LastPriceHintProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-ui border border-field py-[9px] pr-3 pl-7 leading-6">
      <div
        className="flex gap-2 text-[13px] text-muted"
        style={{ marginTop: `calc(${linesAbove * 1.5}rem - ${scrolled}px)` }}
      >
        <span
          aria-hidden
          className="invisible mr-auto min-w-0 overflow-hidden pr-4 text-[15px] whitespace-pre"
        >
          {typed}
        </span>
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
        {/* It is cut first, so the proposal stays in view. */}
        <span className="shrink-9999 truncate">{text}</span>
      </div>
    </div>
  )
}
