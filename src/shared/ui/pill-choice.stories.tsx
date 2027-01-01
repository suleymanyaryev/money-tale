import { useState } from 'react'
import { expect } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { PillChoice } from './pill-choice'

function Choice({ titles, optionClassName }: { titles: string[]; optionClassName?: string }) {
  const [value, setValue] = useState(titles[0]!)
  return (
    <div className="flex max-w-[calc(100vw-2rem)] bg-page p-2">
      <PillChoice
        label="Comparable unit"
        options={titles.map((title) => ({ value: title, title }))}
        value={value}
        onChange={setValue}
        optionClassName={optionClassName}
      />
    </div>
  )
}

const meta = preview.meta({ component: Choice, args: { titles: ['per l', 'per bottle'] } })

export const Two = meta.story()

export const ChosenByKeyboard = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    const chosen = canvas.getByRole('radio', { name: 'per bottle' })
    await expect(chosen).toBeChecked()
    await expect(chosen).toHaveFocus()
  },
})

export const ManyOnAPhone = meta.story({
  args: {
    optionClassName: 'max-lg:py-2',
    titles: ['per bottle', 'per l', 'per pack', 'per piece', 'no unit', `per ${'long'.repeat(15)}`],
  },
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('group')
    await expect(box.scrollWidth).toBe(box.clientWidth)
    await expect(document.documentElement.scrollWidth).toBe(window.innerWidth)
  },
})
