import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { ProposalFoot } from './proposal-foot'

const meta = preview.meta({
  component: ProposalFoot,
  args: { discount: undefined, unplaced: [] },
  decorators: [(Story) => <div className="w-[700px] max-w-full">{Story()}</div>],
})

export const Discount = meta.story({ args: { discount: '-5,00' } })

export const Unplaced = meta.story({
  args: { unplaced: ['KDV 15% girizilen   23,33', 'Bonus: 12 bal'] },
})

export const Both = meta.story({
  args: {
    discount: 'Arzanladyş (karta) -5,00',
    unplaced: ['KDV 15% girizilen   23,33', `A long line ${'* '.repeat(80)}`],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('note', { name: 'Not in any row' })).toBeVisible()
  },
})
