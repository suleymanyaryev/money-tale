import { expect, userEvent, within } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { ForecastCard } from './forecast-card'

const today = 18
const rent = 123_000

/** A month of 31 days with the rent on the first: today is the 18th, and each later day costs 9,000. */
function forecastWith(aDay: number) {
  const spentToday = rent + (today - 1) * aDay
  const days = Array.from({ length: 31 }, (_, index) => ({
    date: `2026-12-${String(index + 1).padStart(2, '0')}`,
    spent: index < today ? rent + index * aDay : undefined,
    forecast: index + 1 >= today ? spentToday + (index + 1 - today) * 9000 : undefined,
    usual: rent + index * 9000,
  }))
  return { days, end: { amount: days[30]!.forecast!, before: days[30]!.usual } }
}

const meta = preview.meta({
  component: ForecastCard,
  args: { currency: 'TMT', forecast: forecastWith(14_050) },
  decorators: [
    (Story) => <div className="w-md max-w-[calc(100vw-2rem)] bg-page p-3.5">{Story()}</div>,
  ],
})

const chartName = /^The expense of December 2026 day by day/

/** The chart loads by itself, after the card. */
const chartIsDrawn = async (element: HTMLElement) =>
  expect(await within(element).findByRole('application', { name: chartName })).toBeVisible()

export const OverTheUsual = meta.story({
  play: ({ canvasElement }) => chartIsDrawn(canvasElement),
})

export const UnderTheUsual = meta.story({
  args: { forecast: forecastWith(5000) },
  play: ({ canvasElement }) => chartIsDrawn(canvasElement),
})

/** As tall as with its numbers. */
export const NotAnswered = meta.story({ args: { forecast: undefined } })

/** The arrow keys go from day to day, and each day says its exact amounts. */
export const ByArrowKeys = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByRole('application', { name: chartName })
    await userEvent.tab()
    await expect(await canvas.findByRole('status')).toHaveTextContent(
      '1 DecThis month 1,230.00Usual month 1,230.00',
    )
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('status')).toHaveTextContent(
      '2 DecThis month 1,370.50Usual month 1,320.00',
    )
    await userEvent.keyboard('{ArrowRight>17/}')
    await expect(canvas.getByRole('status')).toHaveTextContent(
      '19 DecForecast 3,708.50Usual month 2,850.00',
    )
  },
})
