import {
  categoryColors,
  categoryColorStyle,
  type CategoryColor,
} from '@/shared/category/category-colors'
import { cn } from '@/shared/lib/cn'

interface ColorPickerProps {
  value: CategoryColor
  onChange: (color: CategoryColor) => void
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <fieldset>
      <legend className="mb-1">Colour</legend>
      <div className="flex flex-wrap gap-2">
        {categoryColors.map((color) => (
          <label
            key={color}
            title={color}
            className={cn(
              'relative size-8 rounded-full border-3 border-page has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
              color === value && 'ring-2 ring-ink',
            )}
            style={categoryColorStyle(color)}
          >
            <input
              type="radio"
              name="category-color"
              aria-label={color}
              // Over the whole label, so that all of it scrolls into view with the focus.
              className="absolute inset-0 size-full cursor-pointer appearance-none outline-none"
              checked={color === value}
              onChange={() => onChange(color)}
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
