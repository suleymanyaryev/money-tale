import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { ClosedReceiptButton } from './closed-receipt-button'

const receipt = {
  id: 'r1',
  shopId: 'ak-gaya',
  walletId: 'cash',
  printedTotal: 7400,
  lines: [
    { walletId: 'cash', amount: -2000 },
    { walletId: 'cash', amount: -5400 },
  ],
}

const meta = preview.meta({
  component: ClosedReceiptButton,
  args: {
    receipt,
    shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
    wallets: [
      { id: 'cash', currency: 'TMT' },
      { id: 'dollars', currency: 'USD' },
    ],
  },
})

export const Matching = meta.story({
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Ak gaya 2 lines · 74.00 matches' }),
    ).toBeVisible()
  },
})

export const Missing = meta.story({ args: { receipt: { ...receipt, printedTotal: 9900 } } })

export const TooMuch = meta.story({ args: { receipt: { ...receipt, printedTotal: 7000 } } })

export const NoShopOrPrintedTotal = meta.story({
  args: { receipt: { ...receipt, shopId: null, printedTotal: null } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: /^Receipt .* no printed total$/ }),
    ).toBeVisible()
  },
})

export const ALineInAnotherCurrency = meta.story({
  args: {
    receipt: { ...receipt, lines: [...receipt.lines, { walletId: 'dollars', amount: -100 }] },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1 in USD, not counted')).toBeVisible()
  },
})
