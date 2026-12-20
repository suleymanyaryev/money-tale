import { useChosenCategory } from '../stores/chosen-category'
import type { CategoryKind } from '../logic/category-tree'

const tabs: { kind: CategoryKind; title: string }[] = [
  { kind: 'expense', title: 'Expense' },
  { kind: 'income', title: 'Income' },
]

/** Radio buttons give one Tab stop, and Left and Right change the tab. */
export function CategoryTabs() {
  const open = useChosenCategory((state) => state.tab)

  return (
    <fieldset
      aria-label="Category kind"
      className="mt-3 grid grid-cols-2 rounded-ui border border-field bg-surface p-0.5"
    >
      {tabs.map(({ kind, title }) => (
        <label
          key={kind}
          className="rounded-md py-1 text-center has-checked:bg-accent has-checked:font-semibold has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            name="category-kind"
            className="sr-only"
            checked={open === kind}
            onChange={() => useChosenCategory.setState({ tab: kind, chosen: undefined })}
          />
          {title}
        </label>
      ))}
    </fieldset>
  )
}
