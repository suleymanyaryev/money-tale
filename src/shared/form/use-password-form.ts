import { useForm } from 'react-hook-form'

export function usePasswordForm(
  tryPassword: (password: string) => Promise<boolean>,
  wrongMessage: string,
) {
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { password: '' } })

  const submit = handleSubmit(async ({ password }) => {
    if (await tryPassword(password)) {
      return
    }
    setError('password', { message: wrongMessage })
    setFocus('password', { shouldSelect: true })
  })

  return {
    field: register('password'),
    error: errors.password?.message,
    clearError: () => clearErrors('password'),
    submit,
    isSubmitting,
  }
}
