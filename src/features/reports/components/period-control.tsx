import { useNavigate } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { KeyPill } from '@/shared/commands/key-pill'
import { PillChoice } from '@/shared/ui/pill-choice'
import { periodTitle, type ReportPeriod } from '../logic/report-period'
import { chooseSpan } from '../utils/choose-span'
import { stepPeriod } from '../utils/step-period'

const spans = [
  { value: 'month', title: 'Month' },
  { value: 'year', title: 'Year' },
  { value: 'all', title: 'All time' },
] as const

const button =
  'relative grid size-7 place-content-center rounded-full enabled:hover:bg-tint disabled:opacity-30'

export function PeriodControl({ period }: { period: ReportPeriod }) {
  const navigate = useNavigate()
  const isAll = period.span === 'all'
  const step = isAll ? '' : ` ${period.span}`
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <PillChoice
        label="Report period"
        options={spans}
        value={period.span}
        onChange={(span) => chooseSpan(navigate, span)}
      />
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
