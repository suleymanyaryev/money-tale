import { useId } from 'react'
import { FieldError } from './field-error'

/** Spread `refused` after the control's other attributes: its `aria-describedby` holds theirs too. */
export function useRefusal(error: string | undefined, describedBy: string | undefined) {
  const id = useId()
  return {
    refused: error
      ? { 'aria-invalid': true, 'aria-describedby': [describedBy, id].filter(Boolean).join(' ') }
      : undefined,
    reason: error && <FieldError id={id}>{error}</FieldError>,
  }
}
