import { Plus } from 'lucide-react'
import { useCommandStore } from '@/shared/commands/commands'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { openAdd } from '../utils/open-add'

export function AddButton() {
  const armed = useCommandStore((state) => state.armed)
  return (
    <Button primary className="ml-auto" onClick={openAdd}>
      <Plus size={14} aria-hidden /> Add {armed && <Kbd shortcut="prefix n" />}
    </Button>
  )
}
