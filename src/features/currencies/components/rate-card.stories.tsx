import { expect, fn } from 'storybook/test'
import { SettingGroup } from '@/shared/ui/setting-group'
import preview from '../../../../.storybook/preview'
import { RateCard } from './rate-card'

const meta = preview.meta({
  component: RateCard,
  args: {
    currency: 'USD',
    mainCurrency: 'TMT',
    today: '2026-12-20',
    rates: [],
    onDelete: fn(),
    onSave: fn(async () => {}),
  },
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div className="max-w-2xl">
        <SettingGroup title="Currencies">{Story()}</SettingGroup>
      </div>
    ),
  ],
})

const earlier = { id: 'a', startDate: '2026-06-01', rate: 19.2 }
const now = { id: 'b', startDate: '2026-11-01', rate: 19.5 }
const later = { id: 'c', startDate: '2027-01-01', rate: 19.8 }

export const Current = meta.story({ args: { rates: [earlier, now] } })

export const CurrentWithNext = meta.story({ args: { rates: [earlier, now, later] } })

export const OnlyLater = meta.story({ args: { rates: [later] } })

export const None = meta.story()

export const ChangeRate = meta.story({
  args: { rates: [now] },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Change rate' }))
    await userEvent.type(canvas.getByLabelText('TMT for 1 USD'), '19,8{Enter}')
    await expect(args.onSave).toHaveBeenCalledWith({
      currency: 'USD',
      rate: 19.8,
      startDate: '2026-12-20',
    })
  },
})

export const RefusedRate = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('TMT for 1 USD'), '0{Enter}')
    await expect(await canvas.findByText('a rate must be above zero')).toBeVisible()
  },
})

export const NotSaved = meta.story({
  args: { onSave: () => Promise.reject(new Error('disk full')) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('TMT for 1 USD'), '19.5{Enter}')
    await expect(await canvas.findByRole('alert')).toBeVisible()
  },
})

export const DeleteRate = meta.story({
  args: { rates: [earlier, now] },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('All rates (2)'))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete the rate from 1 Nov 2026' }))
    await expect(args.onDelete).toHaveBeenCalledWith('b')
  },
})
