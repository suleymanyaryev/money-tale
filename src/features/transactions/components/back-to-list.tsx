import { ArrowLeft } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { useList } from '../stores/list'

/** On a phone, where the pane is over the list. */
export function BackToList({ onBack }: { onBack?: () => void }) {
  return (
    <Button
      className="m-3 lg:hidden"
      onClick={() => {
        useList.setState({ searchFormOpen: false, paneOpen: false })
        onBack?.()
      }}
    >
      <ArrowLeft size={14} aria-hidden /> Back to the list
    </Button>
  )
}
