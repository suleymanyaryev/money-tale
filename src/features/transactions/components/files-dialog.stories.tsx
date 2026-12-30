import { expect, screen, waitFor } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { useChosenPhotos } from '../stores/chosen-photos'
import { FilesDialog } from './files-dialog'

const files = ['IMG_2290.jpg', 'IMG_2291.heic', 'IMG_2292.jpg'].map((name) => new File([], name))

const meta = preview.meta({
  component: FilesDialog,
  beforeEach: () => {
    useChosenPhotos.setState({
      chosen: { files, top: { date: '2026-12-20', walletId: 'cash' } },
    })
    return () => useChosenPhotos.setState({ chosen: undefined })
  },
})

export const OneReceiptEach = meta.story({
  play: async () => {
    await expect(await screen.findByRole('dialog', { name: 'Scan 3 files' })).toBeVisible()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Scan' })).toHaveFocus())
    await expect(screen.getByText('Receipt 3')).toBeVisible()
  },
})

export const OneLongReceipt = meta.story({
  play: async ({ userEvent }) => {
    await userEvent.click(
      await screen.findByRole('checkbox', { name: 'These are one long receipt' }),
    )
    await expect(screen.getByText('Photo 3')).toBeVisible()
  },
})
