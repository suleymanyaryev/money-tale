import { Controller, useForm } from 'react-hook-form'
import { checkResolver } from '@/shared/form/check-resolver'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { DateField } from '@/shared/ui/date-field'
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
    formState: { errors },
  } = useForm<RateValues, unknown, RateDraft>({
    // Until the user picks a date it follows today, which moves on at midnight.
    values: { currency, rate: '', startDate: today },
    resetOptions: { keepDirtyValues: true },
    resolver: checkResolver(checkRateForm),
    reValidateMode: 'onSubmit',
  })

  const submit = handleSubmit(async (draft) => {
    try {
      await onSave(draft)
      // A card with no rate today keeps its form open, also after saving a later rate.
      // `resetOptions` apply here too, so the typed text is dropped on purpose. The compiler keeps
      // each field's `register` result, so the fields have to keep their refs.
      reset(undefined, { keepDirtyValues: false, keepFieldsRef: true })
      onSaved()
    } catch (error) {
      console.error('Could not save the rate', error)
      setError('root', { message: 'The rate could not be saved. Try again.' })
    }
  })

  return (
    <form
      aria-label={`${currency} rate`}
      className="mt-3 grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
      onChange={() => clearErrors(['rate', 'startDate'])}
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
              // A day of the calendar sends no change event, which the form listens to.
              clearErrors(['rate', 'startDate'])
            }}
            {...field}
          />
        )}
      />
      <div className="flex gap-2 sm:mt-7">
        <Button primary type="submit">
          Save
        </Button>
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
      </div>
      {errors.root && (
        <p role="alert" className="text-danger sm:col-span-3">
          {errors.root.message}
        </p>
      )}
    </form>
  )
}
