import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import {
  nearMatch,
  newItem,
  noEarlierMatch,
  noItem,
  partOfEarlier,
  reasonsOfNumbers,
  unknownUnit,
} from '../logic/row-reasons'
import { RowReasons } from './row-reasons'

const fields = ['printed_text', 'quantity', 'unit', 'size', 'unit_price', 'amount', 'discount']
const ofNumbers = reasonsOfNumbers({
  printed_text: 'SUT 1L',
  quantity: '-2',
  unit: null,
  size: null,
  unit_price: '6.25',
  amount: '12.00',
  discount: null,
  price_before_discount: null,
  unsure: fields,
  suggestion: null,
})
const each = [
  nearMatch('SUT 1LT'),
  noEarlierMatch,
  newItem,
  noItem,
  partOfEarlier('unit'),
  unknownUnit('şt'),
  ...ofNumbers,
].map(({ text }) => text)

const meta = preview.meta({
  component: RowReasons,
  args: { span: 2, reasons: [] },
  decorators: [
    (Story) => (
      <table className="w-[700px] max-w-full">
        <tbody>
          <Story />
        </tbody>
      </table>
    ),
  ],
})

export const EachReason = meta.story({
  render: ({ span }) => (
    <>
      {each.map((reason) => (
        <RowReasons key={reason} reasons={[reason]} span={span} />
      ))}
    </>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('check this')).toHaveLength(13 + 2)
  },
})

export const AllInOneLine = meta.story({ args: { reasons: each } })
