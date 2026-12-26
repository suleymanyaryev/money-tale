import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { SelectionBar } from './selection-bar'

const row = (amount: number) => ({
  amount,
  rate: 1,
  categoryId: 'taxi',
  refund: 0,
  transferId: null,
})

const meta = preview.meta({
  component: SelectionBar,
  args: {
    rows: [row(-500), row(-1000), row(-4210)],
    walletId: 'cash',
    wallets: new Map([['cash', { currency: 'TMT' as const }]]),
    mainCurrency: 'TMT',
  },
  // The list at phone width, less the room that Storybook leaves around it.
  decorators: [(Story) => <div className="w-[343px] bg-sunk p-3.5">{Story()}</div>],
})

export const Three = meta.story()

export const NoneYet = meta.story({
  args: { rows: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Change' })).toBeDisabled()
    await expect(canvas.getByRole('button', { name: 'Delete' })).toBeDisabled()
    await expect(canvas.getByRole('button', { name: 'Clear selection' })).toBeEnabled()
  },
})

export const LongSum = meta.story({
  args: { rows: [row(-1_234_567_800), row(-8_765_432_100)] },
})
