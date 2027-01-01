import { Select } from '@/shared/ui/select'
import type { Narrowed, Narrowing } from '../logic/narrowing'

interface NarrowPickersProps extends Narrowed {
  onChange: (narrowing: Narrowing) => void
}

const pickers = [
  { field: 'product', label: 'Product' },
  { field: 'shop', label: 'Shop' },
] as const

export function NarrowPickers({ narrowing, choices, onChange }: NarrowPickersProps) {
  const offered = pickers.filter(({ field }) => choices[field].length > 0)
  return (
    offered.length > 0 && (
      <div className="flex gap-3 max-sm:w-full">
        {offered.map(({ field, label }) => (
          <div key={field} className="min-w-0 flex-1 sm:w-44 sm:flex-none">
            <Select
              label={label}
              hideLabel
              value={narrowing[field] ?? ''}
              options={choices[field]}
              onChange={(value) => onChange({ ...narrowing, [field]: value || undefined })}
            />
          </div>
        ))}
      </div>
    )
  )
}
