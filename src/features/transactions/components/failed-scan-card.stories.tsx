import { expect, mocked } from 'storybook/test'
import { useLiveQuery } from '@/db/use-live-query'
import preview from '../../../../.storybook/preview'
import { withRouter } from '../../../../.storybook/with-router'
import { FailedScanCard } from './failed-scan-card'

const meta = preview.meta({
  component: FailedScanCard,
  args: {
    scan: {
      id: 'one',
      top: { date: '2026-12-20', walletId: 'cash' },
      state: 'failed',
      files: [],
      reason: 'The endpoint did not answer. Check the connection and the base URL.',
    },
    top: { date: '2026-12-20', walletId: 'cash' },
  },
  beforeEach: () => {
    mocked(useLiveQuery).mockReturnValue([])
  },
  decorators: [
    (Story) => <div className="w-[1064px] max-w-full bg-page pb-4">{Story()}</div>,
    withRouter,
  ],
  parameters: { layout: 'fullscreen' },
})

export const Failed = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent('The scan failed')
    await expect(canvas.getByRole('button', { name: 'Scan again' })).toBeEnabled()
    await expect(canvas.getByRole('button', { name: 'Remove' })).toBeVisible()
  },
})
