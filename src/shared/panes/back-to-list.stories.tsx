import preview from '../../../.storybook/preview'
import { BackToList } from './back-to-list'

const meta = preview.meta({
  component: BackToList,
  args: { label: 'Wallets', onClick: () => {} },
})

/** Hidden from the desktop width up. */
export const OnAPhone = meta.story({ globals: { viewport: { value: 'mobile1' } } })
