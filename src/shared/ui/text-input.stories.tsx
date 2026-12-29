import preview from '../../../.storybook/preview'
import { TextInput } from './text-input'

const meta = preview.meta({
  component: TextInput,
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
})

/** The input on its own, for a place with no label above it. */
export const BareInput = meta.story({
  render: () => (
    <div className="grid gap-2">
      <TextInput aria-label="Empty" placeholder="Search icons" />
      <TextInput aria-label="Filled" defaultValue="Home Balance" />
      <TextInput aria-label="Refused" aria-invalid defaultValue="1.840" />
    </div>
  ),
})
