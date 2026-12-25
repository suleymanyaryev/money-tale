import { Controller, type Control } from 'react-hook-form'
import { DateField } from '@/shared/ui/date-field'
import type { EntryDraft, EntryValues } from '../logic/entry-form'

interface EntryDateProps {
  control: Control<EntryValues, unknown, EntryDraft>
  name: 'startDate' | 'endDate'
  label: string
  earliest?: string
  error?: string
  onEdit: () => void
}

export function EntryDate({ control, name, onEdit, ...props }: EntryDateProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, ...field } }) => (
        <DateField
          onChange={(date) => {
            onChange(date)
            onEdit()
          }}
          {...props}
          {...field}
        />
      )}
    />
  )
}
