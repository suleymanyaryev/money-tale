import { Menu } from '@base-ui/react/menu'
import { Ellipsis } from 'lucide-react'
import { useHoldShortcuts } from '@/shared/commands/commands'
import { cn } from '@/shared/lib/cn'
import { optionClass, popupClass } from '@/shared/ui/popup-parts'

const itemClass = cn(optionClass, 'min-h-11 lg:min-h-8')

interface ProfileMenuProps {
  /** Of the profile, so that each button says which row it belongs to. */
  name: string
  onRename: () => void
  onDelete: () => void
  /** Takes the focus when the menu closes, as the button is no Tab stop. */
  finalFocus: () => HTMLElement | null
}

function HoldShortcuts() {
  useHoldShortcuts()
  return null
}

export function ProfileMenu({ name, onRename, onDelete, finalFocus }: ProfileMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        // By keyboard, the prefix keys do what is in the menu.
        tabIndex={-1}
        aria-label={`Actions for ${name}`}
        className="mr-1 grid size-11 shrink-0 place-content-center rounded-ui text-muted hover:bg-tint data-popup-open:bg-tint lg:size-8"
      >
        <Ellipsis aria-hidden className="size-4" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} className="z-50">
          <Menu.Popup
            finalFocus={finalFocus}
            // Tab would leave the menu open, with the focus on a profile behind it.
            onKeyDown={(event) => event.key === 'Tab' && event.preventDefault()}
            className={cn(popupClass, 'min-w-32 py-1')}
          >
            <HoldShortcuts />
            <Menu.Item className={itemClass} onClick={onRename}>
              Rename
            </Menu.Item>
            <Menu.Item className={cn(itemClass, 'text-danger')} onClick={onDelete}>
              Delete…
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
