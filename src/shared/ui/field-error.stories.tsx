import preview from '../../../.storybook/preview'
import { FieldError } from './field-error'

const meta = preview.meta({
  component: FieldError,
  args: { children: 'at most 2 decimals' },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
})

export const Short = meta.story()

export const Wrapping = meta.story({
  args: { children: 'An archived wallet cannot be changed. Bring it back first.' },
})
