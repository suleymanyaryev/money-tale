import { fn } from 'storybook/test'
import type { ComparedTo } from '../logic/compared'
import type { CategoryLine, ParentLine } from '../logic/category-lines'
import { useOpenParents } from '../stores/open-parents'
import preview from '../../../../.storybook/preview'
import { ChangeLists } from './change-lists'

const line = (
  name: string,
  look: Pick<CategoryLine, 'icon' | 'color'>,
  amount: number,
  before?: number,
  children: ParentLine['children'] = [],
): ParentLine => ({ key: name, categoryId: name, name, ...look, amount, before, children })

const food = { icon: 'utensils', color: 'green' } as const
const home = { icon: 'house', color: 'blue' } as const
const none = {
  ...line('No category', { icon: null, color: null }, 4000, 9000),
  categoryId: null,
}
const salary = line('Salary', { icon: 'banknote', color: 'teal' }, 530_000, 512_000)
const gifts = line('Gifts', { icon: 'gift', color: 'pink' }, 0, 6000)

interface Lists {
  expense: ParentLine[]
  income?: ParentLine[]
  comparedTo?: ComparedTo
}
const report = ({ expense, income = [], comparedTo }: Lists) => ({
  lines: { expense, income },
  comparedTo,
})

const usual = { to: 'usual', day: undefined } as const

const parent = line('Food', food, 142_000, 98_000, [
  line('Cafes and restaurants', { ...food, icon: 'coffee' }, 82_000, 30_000),
  line('Market', { ...food, icon: 'carrot' }, 51_000, 68_000),
  line('Food itself', food, 9000, 0),
])

const meta = preview.meta({
  component: ChangeLists,
  args: {
    currency: 'TMT',
    report: report({ expense: [parent], comparedTo: usual }),
    chosenKey: undefined,
    onChoose: fn(),
  },
  beforeEach: () => useOpenParents.setState({ open: new Set() }),
  decorators: [(Story) => <div className="w-4xl max-w-[calc(100vw-2rem)] bg-page">{Story()}</div>],
})

/** Over, under, empty now, as usual, with no category, and the income apart. */
export const Compared = meta.story({
  args: {
    report: report({
      expense: [
        parent,
        line('Gifts', { icon: 'gift', color: 'pink' }, 0, 30_000),
        line('Transport', { icon: 'car', color: 'orange' }, 18_000, 46_000),
        none,
        line('Home', home, 121_000, 120_000),
        line('Commission', { icon: 'percent', color: 'slate' }, 1200, 0),
      ],
      income: [salary, gifts],
      comparedTo: { to: 'usual', day: 18 },
    }),
  },
})

export const ParentOpen = meta.story({
  args: { chosenKey: 'Market' },
  beforeEach: () => useOpenParents.setState({ open: new Set(['Food']) }),
})

export const NoComparison = meta.story({
  args: {
    report: report({
      expense: [
        line('Home', home, 121_000),
        { ...parent, amount: 98_000, before: undefined },
        line('Shoes', { icon: 'shirt', color: 'purple' }, -7000),
      ],
      income: [{ ...salary, before: undefined }],
    }),
  },
})

export const LongNumbers = meta.story({
  args: {
    report: report({ expense: [line('Home', home, 1_234_567_800, 34_567_800)], comparedTo: usual }),
  },
})

/** A year that is not over, beside the same days of the year before. */
export const Year = meta.story({
  args: {
    report: report({
      expense: [parent, line('Home', home, 121_000, 120_000)],
      income: [salary],
      comparedTo: { to: 'year', year: 2025, lastDate: '2025-06-18' },
    }),
  },
})
