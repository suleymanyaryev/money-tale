import { useId, useRef, useState, type SubmitEvent } from 'react'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { FieldError } from '@/shared/ui/field-error'
import { TextField } from '@/shared/ui/text-field'
import { confirmsDelete } from '../logic/delete-confirmation'

interface DeleteProfileDialogProps {
  name: string
  onDelete: () => Promise<boolean>
  onClose: () => void
  finalFocus?: () => HTMLElement | null
}

/** Mount it while a profile waits to be deleted. */
export function DeleteProfileDialog({
  name,
  onDelete,
  onClose,
  finalFocus,
}: DeleteProfileDialogProps) {
  const formId = useId()
  const [typed, setTyped] = useState('')
  const [state, setState] = useState<'asking' | 'deleting' | 'kept'>('asking')
  const fieldRef = useRef<HTMLInputElement>(null)
  const deleting = state === 'deleting'
  const ready = !deleting && confirmsDelete(typed, name)

  const submit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (!ready) {
      return
    }
    // The button that may have the keyboard is disabled now.
    fieldRef.current?.focus()
    setState('deleting')
    if (await onDelete()) {
      onClose()
    } else {
      setState('kept')
    }
  }

  return (
    <Dialog
      title={<>Delete “{name}”?</>}
      description={
        <>
          Everything in this profile is deleted from this device. This cannot be undone.
          {isDesktopApp && ' Its automatic backups stay in their folder.'}
        </>
      }
      finalFocus={finalFocus}
      // It cannot be left while it deletes, as nothing would stop the delete.
      onClose={() => !deleting && onClose()}
      footer={
        <>
          <Button disabled={deleting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={!ready}
            className="border-(--color-error) bg-(--color-error) font-semibold text-(--color-on-error) hover:bg-(--color-error)"
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </>
      }
    >
      <form id={formId} className="grid gap-3" onSubmit={(event) => void submit(event)}>
        <TextField
          ref={fieldRef}
          label={
            <>
              Type <strong className="whitespace-pre-wrap">{name}</strong> to confirm
            </>
          }
          className="w-full"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          readOnly={deleting}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        {state === 'kept' && (
          <FieldError className="wrap-anywhere">
            “{name}” was not fully deleted. It may still be open in another tab. Close that tab and
            try again.
          </FieldError>
        )}
      </form>
    </Dialog>
  )
}
