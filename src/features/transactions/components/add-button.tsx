import { Plus } from 'lucide-react'
import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'
import { openAdd } from '../utils/open-add'

export function AddButton() {
  return (
    <Button primary className="ml-auto" onClick={openAdd}>
      <Plus size={14} aria-hidden /> Add {/* Its right corner is under the number of the pane. */}
      <KeyPill command="add-transactions" place="leftCorner" />
    </Button>
  )
}
