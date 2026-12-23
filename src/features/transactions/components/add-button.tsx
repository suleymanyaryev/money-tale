import { Plus } from 'lucide-react'
import { useCommandStore } from '@/shared/commands/commands'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { openAdd } from '../utils/open-add'

export function AddButton() {
  const armed = useCommandStore((state) => state.armed)
  return (
    <Button
      primary
      className="ml-auto"
      // Leaving the search line takes its hint away, which would move this button mid-click. Any
      // other field has to lose the keyboard here, so that it keeps what was typed.
      onMouseDown={(event) => {
        const focused = document.activeElement
        if (focused?.closest('search')) {
          event.preventDefault()
        }
      }}
      onClick={openAdd}
    >
      <Plus size={14} aria-hidden /> Add {armed && <Kbd shortcut="prefix n" />}
    </Button>
  )
}
