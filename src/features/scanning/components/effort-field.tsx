import { Select } from '@/shared/ui/select'
import type { EndpointTests } from '../hooks/use-endpoint-tests'
import { effortsOf } from '../logic/effort-levels'

interface EffortFieldProps {
  effort: string | null
  model: string
  list: EndpointTests['list']
  onChange: (effort: string | null) => void
}

/** The effort level of the model. Until the list has answered, which levels there are is not known. */
export function EffortField({ effort, model, list, onChange }: EffortFieldProps) {
  const efforts = effortsOf(list?.models, model)
  // The saved level is sent, so it shows also when the list does not have it.
  const names = effort === null || efforts.includes(effort) ? efforts : [...efforts, effort]
  return (
    <Select
      label="Effort level"
      value={effort ?? ''}
      onChange={(value) => onChange(value || null)}
      options={[
        { value: '', label: 'Provider default' },
        ...names.map((name) => ({ value: name, label: name })),
      ]}
      disabled={!list}
    />
  )
}
