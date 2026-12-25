import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface SelectableRowProps {
  /** The element id of the row, whose text names the checkbox. */
  stop: string
  /** Undefined while nothing is selected, and then there is no checkbox. */
  checked: boolean | 'some' | undefined
  /** A range goes to this row from the last one. */
  onSelect: (isRange: boolean) => void
  children: ReactNode
  below?: ReactNode
}

export function SelectableRow({ stop, checked, onSelect, children, below }: SelectableRowProps) {
  return (
    <li className="last:rounded-b-[inherit]">
      <div
        onMouseDown={(event) => {
          // Otherwise the browser selects the text from the last click to this one.
          if (event.shiftKey) {
            event.preventDefault()
          }
        }}
        className={cn(
          // The lines below it are what ends the card.
          !below && 'rounded-b-[inherit]',
          checked !== undefined && 'grid grid-cols-[auto_minmax(0,1fr)]',
          checked === true && 'bg-notice-soft',
        )}
      >
        {checked !== undefined && (
          <label className="grid w-9 cursor-pointer place-content-center max-lg:w-11">
            <input
              type="checkbox"
              tabIndex={-1}
              aria-labelledby={stop}
              checked={checked === true}
              ref={(box) => {
                if (box) {
                  box.indeterminate = checked === 'some'
                }
              }}
              onChange={({ nativeEvent }) => onSelect((nativeEvent as MouseEvent).shiftKey)}
              className="size-4 accent-accent"
            />
          </label>
        )}
        {children}
      </div>
      {below}
    </li>
  )
}
