import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { useRef, useState, type ReactNode, type RefObject } from 'react'
import { useHoldShortcuts } from '@/shared/commands/commands'
import { giveKeyboardBack } from '@/shared/panes/pane-moves'
import { ScrollArea } from './scroll-area'

interface DialogProps {
  title: ReactNode
  description?: ReactNode
  /** The buttons. */
  footer: ReactNode
  children?: ReactNode
  /** Escape or a click outside. It stays open until its parent stops rendering it. */
  onClose: () => void
  /**
   * Missing for the first control. 'content' is all above the footer, where the arrows scroll at
   * once.
   */
  initialFocus?: RefObject<HTMLElement | null> | 'content'
  /** Missing for what had the keyboard before, or the active pane once that is gone. */
  finalFocus?: () => HTMLElement | null
}

/** Mounted only while open. */
export function Dialog({
  title,
  description,
  footer,
  children,
  onClose,
  initialFocus,
  finalFocus,
}: DialogProps) {
  useHoldShortcuts()
  const [openedFrom] = useState(() => document.activeElement)
  // The title is in it: focus on a part that starts below the top would scroll to that part.
  const contentRef = useRef<HTMLDivElement>(null)

  // By hand: Base UI would give the keyboard to the first control of a part that holds it, and
  // to nothing after the palette, whose field is gone by the time the dialog closes.
  const giveBack = () => {
    if (
      openedFrom instanceof HTMLElement &&
      openedFrom !== document.body &&
      openedFrom.isConnected
    ) {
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
          initialFocus={initialFocus === 'content' ? contentRef : initialFocus}
          finalFocus={finalFocus ?? giveBack}
          className="fixed inset-x-4 top-[10dvh] z-50 mx-auto flex max-h-[80dvh] max-w-md flex-col overflow-hidden rounded-xl border border-field bg-page"
        >
          <ScrollArea>
            <div
              ref={contentRef}
              tabIndex={initialFocus === 'content' ? -1 : undefined}
              className="grid gap-3 p-4 outline-none"
            >
              <div className="grid gap-1">
                <BaseDialog.Title className="text-lg font-bold wrap-anywhere">
                  {title}
                </BaseDialog.Title>
                {description ? (
                  <BaseDialog.Description className="text-sm">{description}</BaseDialog.Description>
                ) : null}
              </div>
              {children}
            </div>
            <div className="sticky bottom-0 flex justify-end gap-2 border-t border-edge bg-page p-3">
              {footer}
            </div>
          </ScrollArea>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
