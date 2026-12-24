import { Plus } from 'lucide-react'
import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'
import { openAdd } from '../utils/open-add'

export function AddButton() {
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
      <Plus size={14} aria-hidden /> Add <KeyPill command="add-transactions" />
    </Button>
  )
}
