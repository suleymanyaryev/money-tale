import { Plus } from 'lucide-react'
import preview from '../../../.storybook/preview'
import { Button } from './button'

const meta = preview.meta({ component: Button, args: { children: 'Add account' } })

export const Default = meta.story()

export const Primary = meta.story({ args: { primary: true } })

export const Disabled = meta.story({ args: { disabled: true } })

export const Busy = meta.story({ args: { primary: true, busy: true, children: 'Save' } })

export const WithIcon = meta.story({
  args: {
    primary: true,
    children: (
      <>
        <Plus size={16} aria-hidden />
        Add account
      </>
    ),
  },
})
