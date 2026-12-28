import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { checkResolver } from '@/shared/form/check-resolver'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { checkNewProfileForm, type NewProfileValues } from '../logic/new-profile-form'
import { ProfileScreen } from './profile-screen'
import { ProtectFields } from './protect-fields'

interface NewProfileProps {
  takenNames: string[]
  onCreate: (name: string, password?: string) => void | Promise<void>
  /** Given when there are profiles to go back to. */
  onCancel?: () => void
}

export function NewProfile({ takenNames, onCreate, onCancel }: NewProfileProps) {
  const {
    register,
    handleSubmit,
    setFocus,
    clearErrors,
    control,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<NewProfileValues, unknown, { name: string; password?: string }>({
    // The first profile of a device gets a name, so that only the password is left to type.
    defaultValues: { name: onCancel ? '' : 'Main', noPassword: false, password: '', again: '' },
    resolver: checkResolver((values: NewProfileValues) => checkNewProfileForm(values, takenNames)),
    reValidateMode: 'onSubmit',
  })

  // Selected, so that Enter takes the name and typing replaces it.
  useEffect(() => setFocus('name', { shouldSelect: true }), [setFocus])

  const submit = handleSubmit(({ name, password }) => onCreate(name, password))

  return (
    <ProfileScreen title="New profile">
      <form
        className="grid gap-4"
        onChange={() => clearErrors()}
        onSubmit={(event) => void submit(event)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onCancel?.()
          }
        }}
      >
        <TextField
          label="Name"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        <ProtectFields control={control} register={register} errors={errors} />
        <div className="flex justify-end gap-2">
          {onCancel && <Button onClick={onCancel}>Cancel</Button>}
          {/* Making the key takes a moment, in which a second Enter would make a second profile. */}
          <Button primary type="submit" disabled={isSubmitting || isSubmitSuccessful}>
            Create
          </Button>
        </div>
      </form>
    </ProfileScreen>
  )
}
