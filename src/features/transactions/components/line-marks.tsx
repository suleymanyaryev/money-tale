import { Fragment } from 'react'
import { cn } from '@/shared/lib/cn'
import type { marksOf } from '../logic/several-lines'

interface LineMarksProps {
  marks: ReturnType<typeof marksOf>
  /** How far the quick line is scrolled, in pixels. */
  scrolled: { top: number; left: number }
  /** The quick line cuts its text 8rem earlier, for the chip of the last price. */
  chipRoom: boolean
}

/** Lies over the quick line as the last-price hint does. A textarea cannot style one line. */
export function LineMarks({ marks, scrolled, chipRoom }: LineMarksProps) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-ui border border-field"
    >
      {marks.map(({ line, text, pieces }) => (
        <div
          key={line}
          className="absolute inset-x-0 flex h-6"
          style={{ top: `calc(9px + ${line * 1.5}rem - ${scrolled.top}px)` }}
        >
          {/* With its margins as wide as the gutter of the quick line. */}
          <span className="mt-1 mr-1 ml-2 size-4 shrink-0 rounded-sm bg-danger text-center text-xs leading-4 font-bold text-surface">
            !
          </span>
          <span className={cn('min-w-0 flex-1 overflow-x-clip', chipRoom && 'mr-[calc(8rem-1px)]')}>
            <span
              className="block text-[15px] leading-6 whitespace-pre text-transparent"
              style={{ marginLeft: -scrolled.left }}
            >
              {pieces.map(({ start, end }, at) => (
                <Fragment key={start}>
                  {text.slice(pieces[at - 1]?.end ?? 0, start)}
                  <span className="underline decoration-danger decoration-wavy decoration-[1.5px] underline-offset-[3px] [text-decoration-skip-ink:none]">
                    {text.slice(start, end)}
                  </span>
                </Fragment>
              ))}
            </span>
          </span>
        </div>
      ))}
    </div>
  )
}
