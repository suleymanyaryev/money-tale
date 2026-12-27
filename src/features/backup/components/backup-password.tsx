import { usePasswordForm } from '@/shared/form/use-password-form'
import { TextField } from '@/shared/ui/text-field'

interface BackupPasswordProps {
  /** For the button that submits it, which stands with the other buttons of the dialog. */
  id: string
  onSubmit: (password: string) => Promise<boolean>
}

export function BackupPassword({ id, onSubmit }: BackupPasswordProps) {
  const { field, error, clearError, submit } = usePasswordForm(onSubmit, 'Wrong password')

  return (
    <form
      id={id}
      onChange={clearError}
      onSubmit={(event) => {
        // The first start screen mounts the dialog inside its own form, which React would submit too.
        event.stopPropagation()
        void submit(event)
      }}
    >
      <TextField
        label="Password of this backup"
        type="password"
        autoComplete="current-password"
        error={error}
        {...field}
      />
    </form>
  )
}
