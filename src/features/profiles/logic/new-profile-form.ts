export interface NewProfileValues {
  name: string
}

export function checkNewProfileForm({ name }: NewProfileValues, takenNames: string[]) {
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
