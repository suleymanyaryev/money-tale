import { ArrowLeft } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { uncoverList } from '../utils/list-view'

/** On a phone, where the pane is over the list. */
export function BackToList({ onBack }: { onBack?: () => void }) {
  return (
    <Button
      className="m-3 lg:hidden"
      onClick={() => {
        uncoverList()
        onBack?.()
      }}
    >
      <ArrowLeft size={14} aria-hidden /> Back to the list
    </Button>
  )
}
