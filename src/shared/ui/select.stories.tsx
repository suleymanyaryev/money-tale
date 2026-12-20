import preview from '../../../.storybook/preview'
import { Select } from './select'

const meta = preview.meta({
  component: Select,
  args: {
    label: 'Currency',
    children: (
      <>
        <option value="TMT">TMT, Turkmen manat</option>
        <option value="USD">USD, US dollar</option>
        <option value="EUR">EUR, Euro</option>
      </>
    ),
  },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
})

export const Default = meta.story()

export const Chosen = meta.story({ args: { defaultValue: 'USD' } })

export const Disabled = meta.story({ args: { disabled: true } })
