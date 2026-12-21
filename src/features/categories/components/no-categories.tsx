import { Kbd } from '@/shared/ui/kbd'
import type { CategoryKind } from '../logic/category-tree'

export function NoCategories({ kind }: { kind: CategoryKind }) {
  return (
    <div className="mt-3 rounded-xl border border-edge bg-surface px-4 py-10 text-center">
      <p className="font-semibold">No {kind} categories yet</p>
      <p className="mt-1 text-muted">
        Press <Kbd shortcut="prefix n" /> to add one.
      </p>
    </div>
  )
}
