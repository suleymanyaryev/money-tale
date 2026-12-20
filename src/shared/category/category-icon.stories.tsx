import preview from '../../../.storybook/preview'
import { CategoryIcon } from './category-icon'
import { categoryColors } from './category-colors'
import { categoryIconNames } from './category-icons'

const meta = preview.meta({ component: CategoryIcon, args: { icon: 'utensils', color: 'green' } })

export const Default = meta.story()

/** Every colour, each with a different icon, so a colour that hides its icon shows here. */
export const Colors = meta.story({
  render: () => (
    <div className="flex flex-wrap gap-3">
      {categoryColors.map((color, index) => (
        <CategoryIcon key={color} color={color} icon={categoryIconNames[index]!} size={36} />
      ))}
    </div>
  ),
})

export const Sizes = meta.story({
  render: () => (
    <div className="flex items-end gap-3">
      {[22, 28, 36, 40].map((size) => (
        <CategoryIcon key={size} color="indigo" icon="bus" size={size} />
      ))}
    </div>
  ),
})
