import { ArrowLeft } from 'lucide-react'
import { Button } from '@/shared/ui/button'

interface BackToListProps {
  /** The name of the list it goes back to. */
  label: string
  onClick: () => void
}

/** The phone's way from pane 2 back to the list. The pane's start passes it over. */
export function BackToList({ label, onClick }: BackToListProps) {
  return (
    <Button data-phone-back className="mb-4 lg:hidden" onClick={onClick}>
      <ArrowLeft size={14} aria-hidden /> {label}
    </Button>
  )
}
