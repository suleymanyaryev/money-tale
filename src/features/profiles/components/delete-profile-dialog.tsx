import { Dialog } from '@base-ui/react/dialog'
import { useRef, useState, type SubmitEvent } from 'react'
import { useHoldShortcuts } from '@/shared/commands/commands'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { Button } from '@/shared/ui/button'
import { FieldError } from '@/shared/ui/field-error'
import { ScrollArea } from '@/shared/ui/scroll-area'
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
  useHoldShortcuts()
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
    // It cannot be left while it deletes, as nothing would stop the delete.
    <Dialog.Root open onOpenChange={() => !deleting && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Popup
          finalFocus={finalFocus}
          className="fixed inset-x-4 top-[10dvh] z-50 mx-auto flex max-h-[80dvh] max-w-sm flex-col overflow-hidden rounded-xl border border-field bg-page"
        >
          <ScrollArea>
            <form className="grid gap-3 p-4" onSubmit={(event) => void submit(event)}>
              <Dialog.Title className="text-lg font-bold wrap-anywhere">
                Delete “{name}”?
              </Dialog.Title>
              <Dialog.Description className="text-sm">
                Everything in this profile is deleted from this device. This cannot be undone.
                {isDesktopApp && ' Its automatic backups stay in their folder.'}
              </Dialog.Description>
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
                  “{name}” was not fully deleted. It may still be open in another tab. Close that
                  tab and try again.
                </FieldError>
              )}
              <div className="flex justify-end gap-2">
                <Button disabled={deleting} onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!ready}
                  className="border-(--color-error) bg-(--color-error) font-semibold text-(--color-on-error) hover:bg-(--color-error)"
                >
                  {deleting ? 'Deleting…' : 'Delete'}
                </Button>
              </div>
            </form>
          </ScrollArea>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
