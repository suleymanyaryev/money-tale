import preview from '../../../.storybook/preview'
import { Kbd } from './kbd'

const meta = preview.meta({ component: Kbd })

export const SingleKey = meta.story({ args: { shortcut: 't' } })

/** Shows Cmd on a Mac and Ctrl elsewhere. */
export const WithModKey = meta.story({ args: { shortcut: 'mod+k' } })
