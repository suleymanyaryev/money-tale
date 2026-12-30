import { useNavigate } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { KeyPill } from '@/shared/commands/key-pill'
import { periodTitle, type ReportPeriod } from '../logic/report-period'
import { chooseSpan } from '../utils/choose-span'
import { stepPeriod } from '../utils/step-period'

const spans = [
  { span: 'month', title: 'Month' },
  { span: 'year', title: 'Year' },
  { span: 'all', title: 'All time' },
] as const

const button =
  'relative grid size-7 place-content-center rounded-full enabled:hover:bg-tint disabled:opacity-30'

export function PeriodControl({ period }: { period: ReportPeriod }) {
  const navigate = useNavigate()
  const isAll = period.span === 'all'
  const step = isAll ? '' : ` ${period.span}`
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {/* Radio buttons give one Tab stop, and Left and Right change the choice. */}
      <fieldset
        aria-label="Report period"
        className="flex rounded-full border border-edge bg-surface p-0.5 text-[13px]"
      >
        {spans.map(({ span, title }) => (
          <label
            key={span}
            className="rounded-full px-3 py-0.5 whitespace-nowrap hover:bg-tint has-checked:bg-accent has-checked:font-semibold has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name="report-span"
              className="sr-only"
              checked={period.span === span}
              onChange={() => chooseSpan(navigate, span)}
            />
            {title}
          </label>
        ))}
      </fieldset>
      <div role="group" aria-label="Shown report period" className="flex items-center gap-0.5">
        <button
          type="button"
          aria-label={`Previous${step}`}
          disabled={isAll}
          onClick={() => stepPeriod(navigate, -1)}
          className={button}
        >
          <ChevronLeft size={16} aria-hidden />
          <KeyPill command="previous-report-period" />
        </button>
        <span className="min-w-32 text-center font-semibold whitespace-nowrap">
          {periodTitle(period)}
        </span>
        <button
          type="button"
          aria-label={`Next${step}`}
          disabled={isAll}
          onClick={() => stepPeriod(navigate, 1)}
          className={button}
        >
          <ChevronRight size={16} aria-hidden />
          <KeyPill command="next-report-period" />
        </button>
      </div>
    </div>
  )
}
