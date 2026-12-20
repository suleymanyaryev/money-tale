import { useState } from 'react'
import { fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import type { CategoryColor } from '@/shared/category/category-colors'
import { ColorPicker } from './color-picker'

const meta = preview.meta({
  component: ColorPicker,
  args: { value: 'green', onChange: fn() },
  render: (args) => {
    const [value, setValue] = useState<CategoryColor>(args.value)
    return <ColorPicker value={value} onChange={setValue} />
  },
})

export const Default = meta.story()

export const Chosen = meta.story({ args: { value: 'purple' } })
