import type { FieldError, FieldErrors, FieldValues, Resolver } from 'react-hook-form'

type Check<Values, Draft> = (
  values: Values,
) => { ok: true; draft: Draft } | { ok: false; errors: Partial<Record<keyof Values, string>> }

/** Lets a pure check function do the form's validating: the draft goes to `handleSubmit`, the reasons to the fields. */
export function checkResolver<Values extends FieldValues, Draft>(
  check: Check<Values, Draft>,
): Resolver<Values, unknown, Draft> {
  return (values) => {
    const result = check(values)
    if (result.ok) return { values: result.draft, errors: {} }
    const errors: Record<string, FieldError> = {}
    for (const [field, message] of Object.entries(result.errors)) {
      if (message) errors[field] = { type: 'check', message }
    }
    return { values: {}, errors: errors as FieldErrors<Values> }
  }
}
