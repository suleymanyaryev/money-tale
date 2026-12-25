import { useState } from 'react'
import { expect, waitFor } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { ScrollArea } from './scroll-area'

const lines = Array.from({ length: 30 }, (_, at) => `Line ${at + 1}`)

const meta = preview.meta({
  component: ScrollArea,
  args: {
    role: 'region',
    'aria-label': 'Lines',
    className: 'h-60 w-72 rounded-xl border border-edge bg-surface',
    contentClassName: 'p-3',
  },
})

const barsOf = (scroller: HTMLElement) => {
  const bars = scroller.nextElementSibling!
  return {
    vertical: bars.querySelector(':scope [data-orientation="vertical"] > *'),
    horizontal: bars.querySelector(':scope [data-orientation="horizontal"] > *'),
  }
}

const opacityOf = (scroller: HTMLElement) =>
  Number(getComputedStyle(scroller.nextElementSibling!).opacity)

const buttons = lines.map((line) => (
  <button key={line} type="button" className="block w-full py-1 text-left">
    {line}
  </button>
))

/** The bar lies over the content, and is there only while the area is hovered or scrolls. */
export const TallContent = meta.story({
  args: { children: buttons },
  play: async ({ canvas, userEvent, step }) => {
    const scroller = canvas.getByRole('region')
    const line = canvas.getByRole('button', { name: 'Line 1' })
    const { width } = line.getBoundingClientRect()

    await step('hidden at rest, with no width taken from the content', async () => {
      await waitFor(() => expect(barsOf(scroller).vertical).toBeInTheDocument())
      await expect(barsOf(scroller).horizontal).toBeNull()
      await waitFor(() => expect(opacityOf(scroller)).toBe(0))
      await expect(scroller.offsetWidth).toBe(scroller.clientWidth)
    })
    await step('a pill of 6 pixels, 2 pixels from the edge', async () => {
      const thumb = barsOf(scroller).vertical!.getBoundingClientRect()
      await expect(thumb.width).toBe(6)
      await expect(scroller.getBoundingClientRect().right - thumb.right).toBe(2)
    })
    await step('shows while code scrolls it, then goes', async () => {
      scroller.scrollTop = 200
      await waitFor(() => expect(opacityOf(scroller)).toBe(1))
      // One that runs would slow every key down.
      const [shown] = scroller.nextElementSibling!.getAnimations()
      await expect(shown!.playState).toBe('paused')
      await expect(line.getBoundingClientRect().width).toBe(width)
      await waitFor(() => expect(opacityOf(scroller)).toBe(0), { timeout: 3000 })
    })
    await step('is no Tab stop', async () => {
      await userEvent.tab()
      await expect(line).toHaveFocus()
    })
  },
})

/** The browser alone would stop at the edge of the button, with the outline around it cut. */
export const TabToALineBelow = meta.story({
  args: { children: buttons },
  play: async ({ canvas, userEvent, step }) => {
    const area = canvas.getByRole('region').getBoundingClientRect()
    await step('down', async () => {
      for (const line of lines.slice(0, 20)) {
        await userEvent.tab()
        const button = canvas.getByRole('button', { name: line })
        await expect(button).toHaveFocus()
        await expect(area.bottom - button.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(3)
      }
    })
    await step('and back up', async () => {
      for (const line of lines.slice(0, 19).toReversed()) {
        await userEvent.tab({ shift: true })
        const button = canvas.getByRole('button', { name: line })
        await expect(button).toHaveFocus()
        await expect(button.getBoundingClientRect().top - area.top).toBeGreaterThanOrEqual(6)
      }
    })
  },
})

export const WideContent = meta.story({
  args: {
    children: (
      <button type="button" className="w-[60rem] text-left">
        One line that is much wider than the area around it
      </button>
    ),
  },
  play: async ({ canvas }) => {
    const scroller = canvas.getByRole('region')
    await waitFor(() => expect(barsOf(scroller).horizontal).toBeInTheDocument())
    await expect(barsOf(scroller).vertical).toBeNull()
    const thumb = barsOf(scroller).horizontal!.getBoundingClientRect()
    await expect(thumb.height).toBe(6)
    await expect(scroller.getBoundingClientRect().bottom - thumb.bottom).toBe(2)
  },
})

/** The bar follows what comes while the pointer rests on the area, and is right when it comes back. */
export const ContentThatGrows = meta.story({
  render: function Growing(args) {
    const [shown, setShown] = useState(1)
    return (
      <>
        <button type="button" onClick={() => setShown(shown + 20)}>
          More
        </button>
        <ScrollArea {...args}>
          {Array.from({ length: shown }, (_, at) => (
            <button
              key={at}
              type="button"
              onClick={() => setShown(shown + 20)}
              className="block"
            >
              Line {at + 1}
            </button>
          ))}
        </ScrollArea>
      </>
    )
  },
  play: async ({ canvas, userEvent }) => {
    const scroller = canvas.getByRole('region')
    const thumbHeight = () => barsOf(scroller).vertical!.getBoundingClientRect().height
    await userEvent.click(canvas.getByRole('button', { name: 'More' }))
    await userEvent.hover(canvas.getByRole('button', { name: 'Line 1' }))
    await waitFor(() => expect(barsOf(scroller).vertical).toBeInTheDocument())
    const { height } = barsOf(scroller).vertical!.getBoundingClientRect()
    await userEvent.click(canvas.getByRole('button', { name: 'Line 1' }))
    await waitFor(() => expect(thumbHeight()).toBeLessThan(height))
  },
})

export const ContentThatFits = meta.story({
  args: { children: 'One short line' },
  play: async ({ canvas }) => {
    const scroller = canvas.getByRole('region')
    await expect(barsOf(scroller)).toEqual({ vertical: null, horizontal: null })
  },
})
