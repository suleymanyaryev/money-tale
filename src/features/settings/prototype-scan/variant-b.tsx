// PROTOTYPE (receipt scanning settings), variant B, "Steps": four numbered steps on a rail. A step
// is done, current or locked; a locked one is one dim line. The title says whether scanning is
// ready.
import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { Fake } from './fake-endpoint'
import {
  AdvancedToggle,
  Cleared,
  ConnectionTest,
  EffortField,
  ExtraHeaders,
  ImageTest,
  KeyField,
  ModelField,
  Notes,
  StyleChoice,
  TokenCap,
  UrlField,
} from './fields'

interface StepProps {
  number: number
  title: string
  status: 'done' | 'current' | 'failed' | 'locked'
  locked?: string
  last?: boolean
  children: ReactNode
}

export function Step({ number, title, status, locked, last, children }: StepProps) {
  return (
    <li className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3">
      <span className="grid justify-items-center">
        <span
          aria-hidden
          className={cn(
            'grid size-7 place-items-center rounded-full border text-[13px] font-bold',
            status === 'done' && 'border-transparent bg-(--color-success) text-(--color-on-success)',
            status === 'current' && 'border-accent bg-surface text-anchor',
            status === 'failed' && 'border-transparent bg-(--color-error) text-(--color-on-error)',
            status === 'locked' && 'border-dashed border-field text-muted opacity-60',
          )}
        >
          {status === 'done' ? <Check size={15} /> : number}
        </span>
        {!last && <span className={cn('w-px flex-1 bg-edge', status === 'done' && 'bg-(--color-success-border)')} />}
      </span>
      <div className={cn('grid gap-2', !last && 'pb-4')}>
        <h3 className={cn('min-h-7 font-semibold leading-7', status === 'locked' && 'font-normal text-muted opacity-60')}>
          {title}
          {status === 'locked' && <span> · {locked}</span>}
        </h3>
        {status !== 'locked' && children}
      </div>
    </li>
  )
}

const label = 'grid content-start gap-1 text-sm text-muted *:text-ink'

export function VariantB({ fake }: { fake: Fake }) {
  const { test, model, image, advanced } = fake.endpoint
  const tested = test === 'passed'
  const ready = tested && image === 'passed'
  const failedTest = test === 'wrong-key' || test === 'no-answer'
  return (
    <section>
      <h2 className="mb-3 flex flex-wrap items-center gap-2 font-semibold">
        Receipt scanning
        <span
          className={cn(
            'rounded-sm px-1.5 text-xs font-semibold',
            ready ? 'bg-(--color-success-soft) text-good' : 'bg-tint text-muted',
          )}
        >
          {ready ? 'ready to scan' : 'not set up'}
        </span>
      </h2>
      <ol className="grid">
        <Step number={1} title="The endpoint" status={fake.canTest ? 'done' : 'current'}>
          <StyleChoice fake={fake} />
          <div className="grid gap-2 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <label className={label}>
              Base URL
              <UrlField fake={fake} />
            </label>
            <label className={label}>
              Key
              <KeyField fake={fake} />
            </label>
          </div>
        </Step>
        <Step
          number={2}
          title="Connection test"
          status={tested ? 'done' : failedTest ? 'failed' : fake.canTest ? 'current' : 'locked'}
          locked="after the base URL and the key"
        >
          <ConnectionTest fake={fake} />
          <Cleared fake={fake} />
        </Step>
        <Step
          number={3}
          title="Model and effort"
          status={!tested ? 'locked' : model ? 'done' : 'current'}
          locked="after the connection test"
        >
          <div className="grid gap-2 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <label className={label}>
              Model
              <ModelField fake={fake} />
            </label>
            <label className={label}>
              Effort level
              <EffortField fake={fake} />
            </label>
          </div>
        </Step>
        <Step
          number={4}
          title="Image test"
          status={
            !tested || !model ? 'locked' : image === 'passed' ? 'done' : image === 'failed' ? 'failed' : 'current'
          }
          locked="after a model is chosen"
          last
        >
          <ImageTest fake={fake} />
        </Step>
      </ol>
      <div className="mt-3 grid gap-2 border-t border-edge pt-2">
        <AdvancedToggle fake={fake} />
        {advanced && (
          <div className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <label className={label}>
              Cap on reply tokens
              <TokenCap fake={fake} />
            </label>
            <label className={label}>
              Extra headers
              <ExtraHeaders fake={fake} />
            </label>
          </div>
        )}
        <Notes />
      </div>
    </section>
  )
}
