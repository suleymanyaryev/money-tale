import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { checkResolver } from '@/shared/form/check-resolver'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { checkNewProfileForm, type NewProfileValues } from '../logic/new-profile-form'
import { ProfileScreen } from './profile-screen'

interface NewProfileProps {
  takenNames: string[]
  onCreate: (name: string) => void
  /** Given when there are profiles to go back to. */
  onCancel?: () => void
}

export function NewProfile({ takenNames, onCreate, onCancel }: NewProfileProps) {
  const {
    register,
    handleSubmit,
    setFocus,
    clearErrors,
    formState: { errors },
  } = useForm<NewProfileValues, unknown, NewProfileValues>({
    // The first profile of a device gets a name, so that it takes one key.
    defaultValues: { name: onCancel ? '' : 'Main' },
    resolver: checkResolver((values: NewProfileValues) => checkNewProfileForm(values, takenNames)),
    reValidateMode: 'onSubmit',
  })

  // Selected, so that Enter takes the name and typing replaces it.
  useEffect(() => setFocus('name', { shouldSelect: true }), [setFocus])

  const submit = handleSubmit(({ name }) => onCreate(name))

  return (
    <ProfileScreen title="New profile">
      <form
        className="grid gap-4"
        onChange={() => clearErrors('name')}
        onSubmit={(event) => void submit(event)}
      >
        <TextField
          label="Name"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        <div className="flex justify-end gap-2">
          {onCancel && <Button onClick={onCancel}>Cancel</Button>}
          <Button primary type="submit">
            Create
          </Button>
        </div>
      </form>
    </ProfileScreen>
  )
}
