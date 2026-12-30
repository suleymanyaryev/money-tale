import { Check } from 'lucide-react'
import type { ReactNode, Ref } from 'react'
import { cn } from '@/shared/lib/cn'
import type { StepStatus } from '../logic/endpoint-steps'

interface StepProps {
  number: number
  title: string
  status: StepStatus
  /** What the step waits for. */
  after?: string
  last?: boolean
  /** The step takes the keyboard for a control that it does not show yet. */
  ref?: Ref<HTMLLIElement>
  onFocus?: () => void
  children: ReactNode
}

/** One step on the rail. A locked one is one dim line. */
export function Step({ number, title, status, after, last, ref, onFocus, children }: StepProps) {
  return (
    <li
      ref={ref}
      tabIndex={ref ? -1 : undefined}
      onFocus={(event) => event.target === event.currentTarget && onFocus?.()}
      aria-current={status === 'current' ? 'step' : undefined}
      className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 outline-none"
    >
      <span aria-hidden className="grid grid-rows-[auto_1fr] justify-items-center">
        <span
          className={cn(
            'grid size-7 place-items-center rounded-full border text-[13px] font-bold',
            status === 'done' &&
              'border-transparent bg-(--color-success) text-(--color-on-success)',
            status === 'current' && 'border-accent bg-surface text-anchor',
            status === 'failed' && 'border-transparent bg-(--color-error) text-(--color-on-error)',
            status === 'locked' && 'border-dashed border-field text-muted',
          )}
        >
          {status === 'done' ? <Check size={15} /> : number}
        </span>
        {!last && (
          <span
            className={cn('w-px bg-edge', status === 'done' && 'bg-(--color-success-border)')}
          />
        )}
      </span>
      <div className={cn('grid gap-2', !last && 'pb-4')}>
        <h3
          className={cn(
            'py-1 leading-5 font-semibold',
            status === 'locked' && 'font-normal text-muted',
          )}
        >
          {title}
          {status === 'done' && <span className="sr-only"> · done</span>}
          {status === 'failed' && <span className="sr-only"> · failed</span>}
          {status === 'locked' && after && <> · after {after}</>}
        </h3>
        {status !== 'locked' && children}
      </div>
    </li>
  )
}
