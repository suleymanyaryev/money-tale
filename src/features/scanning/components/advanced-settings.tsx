import { useId, useState } from 'react'
import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { TextField } from '@/shared/ui/text-field'
import { useCheckedField } from '../hooks/use-checked-field'
import {
  capText,
  headersText,
  isAdvancedSet,
  readCap,
  readHeaders,
} from '../logic/advanced-settings'
import { RefusedLine } from './refused-line'

interface AdvancedSettingsProps {
  endpoint: ScanningEndpoint
  onChange: (fields: Partial<ScanningEndpoint>) => void
}

export function AdvancedSettings({ endpoint, onChange }: AdvancedSettingsProps) {
  // Only as the dialog opens: a value that goes back to its default folds nothing away.
  const [startsOpen] = useState(() => isAdvancedSet(endpoint))
  const id = useId()
  const cap = useCheckedField(capText(endpoint.maxTokens), readCap, (maxTokens) =>
    onChange({ maxTokens }),
  )
  const headers = useCheckedField(headersText(endpoint.extraHeaders), readHeaders, (extraHeaders) =>
    onChange({ extraHeaders }),
  )

  return (
    <details open={startsOpen} className="border-t border-edge pt-3">
      <summary className="cursor-pointer text-muted">Advanced settings</summary>
      <div className="mt-2 grid items-start gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="grid gap-1">
          <TextField
            {...cap.field}
            label="Cap on reply tokens"
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={cap.error ? true : undefined}
            aria-describedby={cap.error ? `${id}-cap-error` : undefined}
            className="tabular-nums"
          />
          {cap.error && <RefusedLine id={`${id}-cap-error`}>{cap.error}</RefusedLine>}
        </div>
        <div className="grid gap-1">
          <label htmlFor={`${id}-headers`}>Extra headers</label>
          <textarea
            {...headers.field}
            id={`${id}-headers`}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={headers.error ? true : undefined}
            aria-describedby={headers.error ? `${id}-error ${id}-hint` : `${id}-hint`}
            className="field-sizing-content min-h-20 min-w-0 rounded-ui border border-field bg-surface px-3 py-1.5 wrap-anywhere aria-invalid:border-danger"
          />
          {headers.error && <RefusedLine id={`${id}-error`}>{headers.error}</RefusedLine>}
          <p id={`${id}-hint`} className="text-xs text-muted">
            One “name: value” per line, sent with every request.
          </p>
        </div>
      </div>
    </details>
  )
}
