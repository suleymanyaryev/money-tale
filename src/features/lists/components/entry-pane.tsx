import type { ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { checkResolver } from '@/shared/form/check-resolver'
import { saveForm } from '@/shared/form/save-form'
import { Button } from '@/shared/ui/button'
import { FieldError } from '@/shared/ui/field-error'
import { TextField } from '@/shared/ui/text-field'
import { whyNotDelete, type Entry, type LatestTransaction } from '../logic/entries'
import type { EntryDraft, EntryFormResult, EntryValues } from '../logic/entry-form'
import { EntryActionBar } from './entry-action-bar'
import { EntryDate } from './entry-date'
import { EventTimeline } from './event-timeline'
import { LatestTransactions } from './latest-transactions'

interface EntryPaneProps {
  entry: Entry
  entries: Entry[]
  /** Such as "person". */
  noun: string
  /** Where a person's debts are. Only a person has it. */
  debts?: ReactNode
  latest: LatestTransaction[] | undefined
  check: (values: EntryValues) => EntryFormResult
  onSave: (draft: EntryDraft) => Promise<void>
  onMerge: (keepId: string) => void
  onDelete: () => void
}

/**
 * Give it a new `key` for each entry, so that the field starts again. An entry with dates is an
 * event, and its pane also draws the timeline and the two date fields.
 */
export function EntryPane({
  entry,
  entries,
  noun,
  debts,
  latest,
  check,
  onSave,
  onMerge,
  onDelete,
}: EntryPaneProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<EntryValues, unknown, EntryDraft>({
    // A field the user has not touched follows the stored entry, which another tab may change.
    values: {
      name: entry.name,
      startDate: entry.startDate ?? '',
      endDate: entry.endDate ?? '',
    },
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    resolver: checkResolver(check),
    reValidateMode: 'onSubmit',
  })

  const startDate = useWatch({ control, name: 'startDate' })

  const submit = handleSubmit(async (draft) => {
    if (await saveForm(() => onSave(draft), `The ${noun} could not be saved.`, setError)) {
      // `resetOptions` apply here too, so the typed text is dropped on purpose. The compiler keeps
      // each field's `register` result, so the fields have to keep their refs.
      reset(undefined, { keepDirtyValues: false, keepFieldsRef: true })
    }
  })

  return (
    <div className="grid max-w-md gap-5">
      <form
        className="grid gap-5"
        onChange={() => clearErrors()}
        onSubmit={(event) => void submit(event)}
      >
        <h2 className="text-lg font-bold">{entry.name}</h2>
        {debts}
        <TextField
          label="Name"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        {entry.startDate !== undefined && (
          <>
            <EventTimeline startDate={entry.startDate} endDate={entry.endDate ?? null} />
            <div className="grid grid-cols-2 items-start gap-3">
              <EntryDate
                control={control}
                name="startDate"
                label="Start"
                error={errors.startDate?.message}
                onEdit={() => clearErrors()}
              />
              <EntryDate
                control={control}
                name="endDate"
                label="End"
                earliest={startDate}
                error={errors.endDate?.message}
                onEdit={() => clearErrors()}
              />
            </div>
          </>
        )}
        {errors.root && <FieldError>{errors.root.message}</FieldError>}
        <div>
          <Button primary type="submit" busy={isSubmitting}>
            Save
          </Button>
        </div>
      </form>
      <LatestTransactions transactions={latest} deletable={!whyNotDelete(entry)} />
      <EntryActionBar
        entry={entry}
        entries={entries}
        noun={noun}
        onMerge={onMerge}
        onDelete={onDelete}
      />
    </div>
  )
}
