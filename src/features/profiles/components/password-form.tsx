import { usePasswordForm } from '@/shared/form/use-password-form'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'

interface PasswordFormProps {
  fieldId: string
  onSubmit: (password: string) => Promise<boolean>
  onClose: () => void
}

export function PasswordForm({ fieldId, onSubmit, onClose }: PasswordFormProps) {
  const { field, error, clearError, submit, isSubmitting } = usePasswordForm(
    onSubmit,
    'Wrong password. Nothing was opened.',
  )

  return (
    <form
      className="px-3 pb-3"
      onChange={clearError}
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
        error={error}
        {...field}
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
