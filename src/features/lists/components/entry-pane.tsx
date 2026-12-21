import { useForm } from 'react-hook-form'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { checkResolver } from '@/shared/form/check-resolver'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import type { Entry, LatestTransaction } from '../logic/entries'
import { checkEntryForm, type EntryValues } from '../logic/entry-form'
import { EntryActionBar } from './entry-action-bar'
import { LatestTransactions } from './latest-transactions'

interface EntryPaneProps {
  entry: Entry
  entries: Entry[]
  /** Such as "person". */
  noun: string
  latest: LatestTransaction[]
  onSave: (draft: { name: string }) => Promise<void>
  onMerge: (keepId: string) => void
  onDelete: () => void
}

/** Give it a new `key` for each entry, so that the field starts again. */
export function EntryPane({
  entry,
  entries,
  noun,
  latest,
  onSave,
  onMerge,
  onDelete,
}: EntryPaneProps) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<EntryValues, unknown, { name: string }>({
    // A field the user has not touched follows the stored entry, which another tab may change.
    values: { name: entry.name },
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    resolver: checkResolver(checkEntryForm),
    reValidateMode: 'onSubmit',
  })

  const submit = handleSubmit(async (draft) => {
    try {
      await onSave(draft)
      // `resetOptions` apply here too, so the typed text is dropped on purpose. The compiler keeps
      // each field's `register` result, so the fields have to keep their refs.
      reset(undefined, { keepDirtyValues: false, keepFieldsRef: true })
    } catch (error) {
      if (error instanceof NameTakenError) {
        setError('name', { message: error.message })
      } else if (error instanceof IntegrityError) {
        setError('root', { message: error.message })
      } else {
        console.error(`Could not save the ${noun}`, error)
        setError('root', { message: `The ${noun} could not be saved. Try again.` })
      }
    }
  })

  return (
    <div className="grid max-w-md gap-5">
      <form
        className="grid gap-5"
        onChange={() => clearErrors(['name'])}
        onSubmit={(event) => void submit(event)}
      >
        <h2 className="text-lg font-bold">{entry.name}</h2>
        <TextField
          label="Name"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        {errors.root && (
          <p role="alert" className="text-danger">
            {errors.root.message}
          </p>
        )}
        <div>
          <Button primary type="submit">
            Save
          </Button>
        </div>
      </form>
      <LatestTransactions transactions={latest} />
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
