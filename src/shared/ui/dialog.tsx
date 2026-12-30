import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { useRef, useState, type ReactNode, type RefObject } from 'react'
import { useHoldShortcuts } from '@/shared/commands/commands'
import { cn } from '@/shared/lib/cn'
import { keepTabInside } from '@/shared/panes/keep-tab-inside'
import { giveKeyboardBack, usePaneStore } from '@/shared/panes/pane-moves'
import { ScrollArea } from './scroll-area'

interface DialogProps {
  title: ReactNode
  description?: ReactNode
  /** The buttons. */
  footer: ReactNode
  /** For steps or fields side by side. On a phone it fills the screen. */
  wide?: boolean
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
  wide,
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
    } else if (usePaneStore.getState().pending === undefined) {
      // Else a pane that is about to show takes it.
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
          // React sends a key on to the pane that mounts the dialog, which would move the keyboard.
          onKeyDown={keepTabInside}
          className={cn(
            'fixed inset-x-4 top-[10dvh] z-50 mx-auto flex max-h-[80dvh] max-w-md flex-col overflow-hidden rounded-xl border border-field bg-page',
            wide &&
              'top-[6dvh] max-h-[88dvh] max-w-2xl max-sm:inset-0 max-sm:max-h-none max-sm:rounded-none max-sm:border-0',
          )}
        >
          <ScrollArea>
            <div
              ref={contentRef}
              tabIndex={initialFocus === 'content' ? -1 : undefined}
              // The browser does not know that the buttons cover the foot of what scrolls.
              className="grid gap-3 p-4 outline-none **:scroll-mb-20"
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
