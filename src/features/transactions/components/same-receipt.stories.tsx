import preview from '../../../../.storybook/preview'
import { SameReceipt } from './same-receipt'

const meta = preview.meta({ component: SameReceipt })

export const Default = meta.story({
  args: { shop: 'Yimpaş', date: '2026-12-18', printedTotal: 8950 },
})
