import { useRef } from 'react'
import { expect, fn } from 'storybook/test'
import { Button } from '@/shared/ui/button'
import { pick } from '@/shared/ui/test-pick'
import preview from '../../../.storybook/preview'
import { MergeInto } from './merge-into'
import { requestMerge } from './merge-request'

const meta = preview.meta({
  component: MergeInto,
  args: {
    rowId: 'apple',
    placeholder: 'Choose an item',
    options: [
      { value: 'pear', label: 'Fruit / Pear' },
      { value: 'milk', label: 'Milk' },
    ],
    onMerge: fn(),
    mergeButton: { current: null },
  },
  // It shows only once it is asked for, and a row has its Merge button above it.
  render: function WithMergeButton(args) {
    const mergeRef = useRef<HTMLButtonElement>(null)
    return (
      <div className="grid w-xl gap-3">
        <div>
          <Button ref={mergeRef} onClick={() => requestMerge(args.rowId)}>
            Merge
          </Button>
        </div>
        <MergeInto {...args} mergeButton={mergeRef} />
      </div>
    )
  },
})

export const NothingPicked = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Merge' }))
    await expect(canvas.getByRole('combobox', { name: 'Merge into' })).toHaveFocus()
  },
})

export const TargetPicked = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Merge' }))
    await pick(userEvent, canvas.getByRole('combobox', { name: 'Merge into' }), 'Fruit / Pear')
    await expect(canvas.getByRole('button', { name: 'Merge into Fruit / Pear' })).toBeVisible()
  },
})
