import { useState } from 'react'
import { categoryColorStyle, type CategoryColor } from '@/shared/category/category-colors'
import { categoryIcons, type CategoryIconName } from '@/shared/category/category-icons'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { searchIcons } from '../logic/icon-search'

interface IconPickerProps {
  value: CategoryIconName
  /** The colour the chosen icon is shown on. */
  color: CategoryColor
  onChange: (icon: CategoryIconName) => void
}

export function IconPicker({ value, color, onChange }: IconPickerProps) {
  const [search, setSearch] = useState('')
  const found = searchIcons(search)

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1">Icon</legend>
      <input
        type="search"
        aria-label="Search icons"
        placeholder="Search icons"
        autoComplete="off"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        // Enter in the search must not save the category.
        onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
        className="min-h-11 rounded-ui border border-field bg-surface px-3 lg:min-h-9"
      />
      <ScrollArea
        className="max-h-44 rounded-ui border border-edge"
        contentClassName="grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-1 p-1.5"
      >
        {found.map((name) => {
          const Icon = categoryIcons[name].icon
          const chosen = name === value
          return (
            <label
              key={name}
              title={categoryIcons[name].name}
              className="relative grid h-10 place-content-center rounded-ui hover:bg-tint has-focus-visible:outline-2 has-focus-visible:outline-accent"
              style={chosen ? categoryColorStyle(color) : undefined}
            >
              <input
                type="radio"
                name="category-icon"
                aria-label={categoryIcons[name].name}
                // Over the whole label, so that all of it scrolls into view with the focus.
                className="absolute inset-0 size-full cursor-pointer appearance-none outline-none"
                checked={chosen}
                onChange={() => onChange(name)}
              />
              <Icon size={18} aria-hidden />
            </label>
          )
        })}
        {found.length === 0 && <p className="col-span-full p-2 text-muted">No icon for that.</p>}
      </ScrollArea>
    </fieldset>
  )
}
