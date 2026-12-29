// PROTOTYPE (receipt scanning settings): the app's `Dialog` (src/shared/ui/dialog.tsx) copied with
// one change, its width (max-w-2xl for max-w-md). The real thing would be a `wide` prop there.
import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { useState, type ReactNode } from 'react'
import { useHoldShortcuts } from '@/shared/commands/commands'
import { giveKeyboardBack } from '@/shared/panes/pane-moves'
import { ScrollArea } from '@/shared/ui/scroll-area'

interface WideDialogProps {
  title: ReactNode
  footer: ReactNode
  children: ReactNode
  onClose: () => void
}

export function WideDialog({ title, footer, children, onClose }: WideDialogProps) {
  useHoldShortcuts()
  const [openedFrom] = useState(() => document.activeElement)
  const giveBack = () => {
    if (openedFrom instanceof HTMLElement && openedFrom !== document.body && openedFrom.isConnected) {
      openedFrom.focus()
    } else {
      giveKeyboardBack()
    }
    return false
  }
  return (
    <BaseDialog.Root open onOpenChange={() => onClose()}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
        <BaseDialog.Popup
          finalFocus={giveBack}
          className="fixed inset-x-4 top-[6dvh] z-50 mx-auto flex max-h-[88dvh] max-w-2xl flex-col overflow-hidden rounded-xl border border-field bg-page"
        >
          <ScrollArea>
            <div className="grid gap-3 p-4 outline-none">
              <BaseDialog.Title className="flex flex-wrap items-center gap-2 text-lg font-bold">
                {title}
              </BaseDialog.Title>
              {children}
            </div>
            <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-edge bg-page p-3">
              {footer}
            </div>
          </ScrollArea>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
