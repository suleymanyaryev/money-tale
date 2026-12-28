export interface NewProfileValues {
  name: string
  noPassword: boolean
  password: string
  again: string
}

/** The rules of a name, which a rename has too. */
export function checkProfileName({ name }: { name: string }, takenNames: string[]) {
  const trimmed = name.trim()
  const refuse = (message: string) => ({ ok: false as const, errors: { name: message } })
  if (!trimmed) {
    return refuse('Give the profile a name')
  }
  // Without regard to capital letters, so that no two rows read the same.
  const lower = trimmed.toLowerCase()
  return takenNames.some((taken) => taken.toLowerCase() === lower)
    ? refuse('There is already a profile with this name')
    : { ok: true as const, draft: { name: trimmed } }
}

export function checkNewProfileForm(values: NewProfileValues, takenNames: string[]) {
  const { noPassword, password, again } = values
  const named = checkProfileName(values, takenNames)
  const errors: Partial<Record<keyof NewProfileValues, string>> = named.ok ? {} : named.errors
  if (!noPassword && !password) {
    errors.password = 'Type a password, or tick “No password”'
  } else if (!noPassword && password.normalize('NFC') !== again.normalize('NFC')) {
    // Compared as the key is made, which reads both forms of a letter as one.
    errors.again = 'The passwords differ'
  }
  return named.ok && Object.keys(errors).length === 0
    ? {
        ok: true as const,
        draft: { ...named.draft, password: noPassword ? undefined : password },
      }
    : { ok: false as const, errors }
}
