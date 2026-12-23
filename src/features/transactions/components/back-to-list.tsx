import { ArrowLeft } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { useList } from '../stores/list'

export function BackToList() {
  return (
    <Button className="m-3 lg:hidden" onClick={() => useList.setState({ paneOpen: false })}>
      <ArrowLeft size={14} aria-hidden /> Back to the list
    </Button>
  )
}
