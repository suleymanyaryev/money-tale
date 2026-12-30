import { expect, waitFor } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { PhotoPane } from './photo-pane'
import { storyReceipt } from './story-receipt'

const meta = preview.meta({
  component: PhotoPane,
  args: {
    receiptId: 'one',
    files: [storyReceipt('CORNER SHOP', 900)],
    top: { date: '2026-12-20', walletId: 'cash' },
  },
  decorators: [(Story) => <div className="grid h-[640px] w-[370px] max-w-full">{Story()}</div>],
  parameters: { layout: 'fullscreen' },
})

export const OnePhoto = meta.story({
  play: async ({ canvas }) => {
    const photo = await canvas.findByRole<HTMLImageElement>('img', { name: 'The receipt' })
    await waitFor(() => expect(photo.naturalWidth).toBe(400))
  },
})

export const TwoPhotos = meta.story({
  args: { files: [storyReceipt('LONG RECEIPT', 420), storyReceipt('ITS SECOND HALF', 700)] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('1 of 2')).toBeVisible()
    await expect(canvas.getByText('2 of 2')).toBeInTheDocument()
  },
})

export const Zoomed = meta.story({
  play: async ({ canvas, userEvent }) => {
    const photo = await canvas.findByRole<HTMLImageElement>('img', { name: 'The receipt' })
    await waitFor(() => expect(photo.naturalWidth).toBe(400))
    const box = canvas.getByRole('region', { name: 'Receipt photo' })
    const middle = () => (box.scrollTop + box.clientHeight / 2) / box.scrollHeight
    box.scrollTop = 100
    const before = middle()
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom in' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom in' }))
    await expect(canvas.getByText('200%')).toBeVisible()
    await expect(box.scrollWidth).toBeGreaterThan(box.clientWidth * 1.8)
    await expect(Math.abs(middle() - before)).toBeLessThan(0.02)

    box.focus()
    const { scrollTop, scrollLeft } = box
    await userEvent.keyboard('{ArrowDown}j{ArrowRight}')
    await expect(box.scrollTop).toBe(scrollTop + 120)
    await expect(box.scrollLeft).toBe(scrollLeft + 60)
    await userEvent.keyboard('k')
    await expect(box.scrollTop).toBe(scrollTop + 60)
  },
})

export const CannotBeShown = meta.story({
  args: { files: [new File(['no picture'], 'broken.jpg', { type: 'image/jpeg' })] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('This photo cannot be shown here.')).toBeVisible()
  },
})
