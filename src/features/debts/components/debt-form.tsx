import { useEffect, type ReactNode } from 'react'
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form'
import { saveForm } from '@/shared/form/save-form'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { FieldError } from '@/shared/ui/field-error'
import { useOpenForm } from '../stores/open-form'

interface DebtFormProps<Values extends FieldValues, Draft> {
  form: UseFormReturn<Values, unknown, Draft>
  title: string
  submitLabel: string
  /** The field that takes the keyboard each time the form is asked for. */
  startField: FieldPath<Values>
  /** What is wrong with the form and is not shown at a field. */
  problem: string | undefined
  saving: boolean
  /** Said when saving fails for no reason the user can act on. */
  failure: string
  onSave: (draft: Draft) => Promise<void>
  onCancel: () => void
  className?: string
  children: ReactNode
}

export function DebtForm<Values extends FieldValues, Draft>({
  form: { handleSubmit, setError, clearErrors, setFocus },
  title,
  submitLabel,
  startField,
  problem,
  saving,
  failure,
  onSave,
  onCancel,
  className,
  children,
}: DebtFormProps<Values, Draft>) {
  const requests = useOpenForm((state) => state.requests)

  // The palette closing returns the focus to where it was, so the focus is taken in an effect.
  useEffect(() => setFocus(startField, { shouldSelect: true }), [requests, setFocus, startField])

  const submit = handleSubmit(async (draft) => {
    await saveForm(() => onSave(draft), failure, setError)
  })

  return (
    <form
      aria-label={title}
      onChange={() => clearErrors()}
      onSubmit={(event) => void submit(event)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          onCancel()
        }
      }}
      className={cn('mt-2 grid gap-3 rounded-xl border border-edge bg-surface p-3', className)}
    >
      <h3 className="text-sm font-semibold wrap-anywhere">{title}</h3>
      {children}
      {problem && <FieldError>{problem}</FieldError>}
      <div className="flex flex-wrap items-center gap-2">
        <Button primary type="submit" busy={saving}>
          {submitLabel}
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
        <span className="text-xs text-muted">Enter saves, Esc cancels.</span>
      </div>
    </form>
  )
}
