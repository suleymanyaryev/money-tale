import { useRouter } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/shared/ui/button'

interface PricesHeadingProps {
  itemName: string
  /** Missing for an item with no parent. */
  parentName?: string
}

export function PricesHeading({ itemName, parentName }: PricesHeadingProps) {
  const router = useRouter()
  return (
    <header className="flex items-center gap-3">
      <Button aria-label="Back" onClick={() => router.history.back()}>
        <ArrowLeft size={14} aria-hidden />
      </Button>
      <h1 className="min-w-0 flex-1 text-xl font-bold wrap-anywhere">
        {parentName && <span className="font-normal text-muted">{parentName} &gt; </span>}
        {itemName}
      </h1>
      <p className="shrink-0 text-xs text-muted">Price history</p>
    </header>
  )
}
