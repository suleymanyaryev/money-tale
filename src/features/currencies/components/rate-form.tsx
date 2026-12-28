import { Controller, useForm } from 'react-hook-form'
import { checkResolver } from '@/shared/form/check-resolver'
import { saveForm } from '@/shared/form/save-form'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { DateField } from '@/shared/ui/date-field'
import { FieldError } from '@/shared/ui/field-error'
import { TextField } from '@/shared/ui/text-field'
import { checkRateForm, type RateDraft, type RateValues } from '../logic/rate-form'

interface RateFormProps {
  currency: CurrencyCode
  mainCurrency: CurrencyCode
  today: string
  /** Moves the focus to the rate field when the form appears. */
  autoFocus?: boolean
  /** Without it there is nothing to go back to, so there is no Cancel. */
  onCancel?: () => void
  /** Called after a save, so the card can close the form. */
  onSaved: () => void
  onSave: (draft: RateDraft) => Promise<unknown>
}

/** The form is there only while it is open, so closing it drops what was typed. */
export function RateForm({
  currency,
  mainCurrency,
  today,
  autoFocus,
  onCancel,
  onSaved,
  onSave,
}: RateFormProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RateValues, unknown, RateDraft>({
    // Until the user picks a date it follows today, which moves on at midnight.
    values: { currency, rate: '', startDate: today },
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    resolver: checkResolver(checkRateForm),
    reValidateMode: 'onSubmit',
  })

  const submit = handleSubmit(async (draft) => {
    const saved = await saveForm(() => onSave(draft), 'The rate could not be saved.', setError)
    if (!saved) {
      return
    }
    // A card with no rate today keeps its form open, also after saving a later rate.
    // `resetOptions` apply here too, so the typed text is dropped on purpose. The compiler keeps
    // each field's `register` result, so the fields have to keep their refs.
    reset(undefined, { keepDirtyValues: false, keepFieldsRef: true })
    onSaved()
  })

  return (
    <form
      aria-label={`${currency} rate`}
      className="mt-3 grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
      onChange={() => clearErrors()}
      onSubmit={(event) => void submit(event)}
    >
      <TextField
        label={`${mainCurrency} for 1 ${currency}`}
        inputMode="decimal"
        autoComplete="off"
        placeholder="19.5"
        autoFocus={autoFocus}
        error={errors.rate?.message}
        {...register('rate')}
      />
      <Controller
        control={control}
        name="startDate"
        render={({ field: { onChange, ...field } }) => (
          <DateField
            label="Starts on"
            error={errors.startDate?.message}
            onChange={(startDate) => {
              onChange(startDate)
              clearErrors()
            }}
            {...field}
          />
        )}
      />
      {/* Above Save. In one row Save is beside the fields, so the reason goes above them all. */}
      {errors.root && (
        <FieldError className="sm:order-first sm:col-span-3">{errors.root.message}</FieldError>
      )}
      <div className="flex gap-2 sm:mt-7">
        <Button primary type="submit" busy={isSubmitting}>
          Save
        </Button>
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  )
}
