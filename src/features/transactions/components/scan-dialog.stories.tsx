import { expect, screen, waitFor } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { useChosenPhotos } from '../stores/chosen-photos'
import { ScanDialog } from './scan-dialog'

const photos = ['IMG_2290.jpg', 'IMG_2291.heic', 'IMG_2292.jpg'].map((name) => new File([], name))
const top = { date: '2026-12-20', walletId: 'cash' }
const listed = (files: File[], leftOut = 0) => ({
  beforeEach: () => {
    useChosenPhotos.setState({ chosen: { files, leftOut, top } })
    return () => useChosenPhotos.setState({ chosen: undefined })
  },
})

const meta = preview.meta({ component: ScanDialog, ...listed(photos) })

export const Empty = meta.story({
  ...listed([]),
  play: async () => {
    await expect(await screen.findByRole('dialog', { name: 'Scan a receipt' })).toBeVisible()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Choose files' })).toHaveFocus())
    await expect(screen.getByRole('button', { name: 'Scan' })).toBeDisabled()
  },
})

export const OneFile = meta.story({
  ...listed(photos.slice(0, 1)),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('button', { name: 'Scan' })).toHaveFocus())
    await expect(screen.queryByRole('checkbox')).toBeNull()
  },
})

export const OneReceiptEach = meta.story({
  play: async () => {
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

export const FilesLeftOut = meta.story({
  ...listed(photos.slice(0, 1), 2),
  play: async () => {
    await expect(await screen.findByRole('status')).toHaveTextContent(
      '2 files were left out: not pictures.',
    )
  },
})
