import { useEffect, type KeyboardEvent } from 'react'
import { useForm } from 'react-hook-form'
import { checkResolver } from '@/shared/form/check-resolver'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { checkNewProfileForm, type NewProfileValues } from '../logic/new-profile-form'

interface RenameProfileProps {
  name: string
  /** The names of the other profiles. */
  takenNames: string[]
  onRename: (name: string) => void
  onClose: () => void
}

/** The name of a row as a field. */
export function RenameProfile({ name, takenNames, onRename, onClose }: RenameProfileProps) {
  const {
    register,
    handleSubmit,
    setFocus,
    clearErrors,
    formState: { errors },
  } = useForm<NewProfileValues, unknown, NewProfileValues>({
    defaultValues: { name },
    resolver: checkResolver((values: NewProfileValues) => checkNewProfileForm(values, takenNames)),
    reValidateMode: 'onSubmit',
  })

  useEffect(() => setFocus('name', { shouldSelect: true }), [setFocus])

  const submit = handleSubmit((values) => {
    onRename(values.name)
    onClose()
  })

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      onClose()
    }
  }

  return (
    <form
      className="flex min-w-0 flex-1 items-start gap-2 p-1"
      onChange={() => clearErrors('name')}
      onSubmit={(event) => void submit(event)}
      onKeyDown={closeOnEscape}
    >
      <div className="min-w-0 flex-1">
        <TextField
          label="Name"
          hideLabel
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
      </div>
      <Button primary type="submit" className="lg:min-h-9">
        Save
      </Button>
    </form>
  )
}
