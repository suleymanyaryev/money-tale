import { useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { TextField } from '@/shared/ui/text-field'
import type { NewProfileValues } from '../logic/new-profile-form'

interface ProtectFieldsProps {
  control: Control<NewProfileValues, unknown, unknown>
  register: UseFormRegister<NewProfileValues>
  errors: FieldErrors<NewProfileValues>
}

export function ProtectFields({ control, register, errors }: ProtectFieldsProps) {
  const noPassword = useWatch({ control, name: 'noPassword' })
  return (
    <>
      {!noPassword && (
        <>
          <TextField
            label="Password"
            type="password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <TextField
            label="Password again"
            type="password"
            autoComplete="new-password"
            error={errors.again?.message}
            {...register('again')}
          />
          <p className="rounded-ui border border-(--color-warning-border) bg-caution-soft px-3 py-2 text-[13px] text-caution">
            <b>A forgotten password loses the data.</b> There is no way back in except a backup.
          </p>
        </>
      )}
      <label className="flex min-h-11 items-center gap-2 lg:min-h-8">
        <input
          type="checkbox"
          className="size-4 accent-accent"
          // WebKit gives a clicked checkbox no focus, and Enter and Escape need it in the form.
          onClick={(event) => event.currentTarget.focus()}
          {...register('noPassword')}
        />
        No password
      </label>
    </>
  )
}
