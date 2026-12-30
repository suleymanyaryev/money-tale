import type { Ref } from 'react'
import type { TestResult } from '@/shared/receipt-reading/scanning-endpoint'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'

interface TestLineProps {
  button: string
  ref: Ref<HTMLButtonElement>
  onTest: () => void
  /** What shows while the test runs, and missing when it does not. */
  running: string | undefined
  result: TestResult | null
  passed: string
}

/** The button of a test and what the test said. */
export function TestLine({ button, ref, onTest, running, result, passed }: TestLineProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button ref={ref} busy={running !== undefined} onClick={onTest}>
        {button}
      </Button>
      <p role="status" className="min-w-0 flex-1 wrap-anywhere">
        {running ? (
          <>
            <Spinner className="mr-2 align-[-2px]" />
            {running}
          </>
        ) : (
          <Said result={result} passed={passed} />
        )}
      </p>
    </div>
  )
}

function Said({ result, passed }: Pick<TestLineProps, 'result' | 'passed'>) {
  if (!result) {
    return <span className="text-muted">Not tested yet.</span>
  }
  return result.ok ? (
    <span className="text-good">{passed}</span>
  ) : (
    <span className="text-danger">{result.reason}</span>
  )
}
