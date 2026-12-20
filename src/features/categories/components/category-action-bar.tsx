import { Archive } from 'lucide-react'
import { Button } from '@/shared/ui/button'

interface CategoryActionBarProps {
  onArchive?: () => void
}

export function CategoryActionBar({ onArchive }: CategoryActionBarProps) {
  return (
    <div className="flex flex-wrap gap-2 border-t border-edge pt-5">
      <Button onClick={onArchive}>
        <Archive size={14} aria-hidden /> Archive
      </Button>
    </div>
  )
}
