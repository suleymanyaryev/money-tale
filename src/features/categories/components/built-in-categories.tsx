import { useId } from 'react'
import { isBuiltInCategory } from '@/shared/category/built-in-categories'
import { CategoryIcon } from '@/shared/category/category-icon'
import type { StoredCategory } from '../logic/own-categories'

const madeBy: Record<string, string> = {
  transfer: 'Made by the app when you move money between wallets.',
  commission: 'The fee of a transfer, or picked by you for a fee paid elsewhere.',
  debt: 'Money you lend to a person or borrow from one, typed with /debt.',
  correction: 'Made by the app when you count a wallet and the amounts differ.',
}

export function BuiltInCategories({ categories }: { categories: StoredCategory[] }) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className="mt-4">
      <h2 id={titleId} className="text-muted">
        Built in
      </h2>
      <ul className="mt-2 overflow-hidden rounded-xl border border-edge bg-surface">
        {categories
          .filter(({ id }) => isBuiltInCategory(id))
          .map(({ id, name, icon, color }) => (
            <li
              key={id}
              className="flex items-center gap-2.5 border-t border-edge px-3 py-2 first:border-0"
            >
              <CategoryIcon icon={icon} color={color!} />
              <div className="min-w-0">
                <p className="font-semibold">{name}</p>
                <p className="text-sm text-muted">{madeBy[id]}</p>
              </div>
            </li>
          ))}
      </ul>
    </section>
  )
}
