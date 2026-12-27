import { useForm } from 'react-hook-form'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'

interface PasswordFormProps {
  fieldId: string
  /** Opens the profile if this is its password, and says whether it was. */
  onSubmit: (password: string) => Promise<boolean>
  onClose: () => void
}

/** The password asked in the row of a profile that has one. */
export function PasswordForm({ fieldId, onSubmit, onClose }: PasswordFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { password: '' } })

  const submit = handleSubmit(async ({ password }) => {
    if (await onSubmit(password)) {
      return
    }
    setError('password', { message: 'Wrong password. Nothing was opened.' })
    setFocus('password', { shouldSelect: true })
  })

  return (
    <form
      className="px-3 pb-3"
      onChange={() => clearErrors('password')}
      onSubmit={(event) => void submit(event)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          onClose()
        }
      }}
    >
      {/* The button is beside the input, so that the message under both has the whole row. */}
      <TextField
        id={fieldId}
        label="Password"
        hideLabel
        type="password"
        // Not from an effect, which may run after the next key is already typed.
        autoFocus
        autoComplete="current-password"
        className="mr-22"
        error={errors.password?.message}
        {...register('password')}
        button={
          <Button
            primary
            type="submit"
            disabled={isSubmitting}
            className="absolute inset-y-0 right-0 w-20 justify-center"
          >
            Open
          </Button>
        }
      />
    </form>
  )
}
