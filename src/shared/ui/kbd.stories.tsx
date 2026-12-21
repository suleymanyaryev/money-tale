import preview from '../../../.storybook/preview'
import { Kbd } from './kbd'

const meta = preview.meta({ component: Kbd })

/** A plain key, which only works inside a pane. */
export const SingleKey = meta.story({ args: { shortcut: 'j' } })

/** Shows Cmd on a Mac and Ctrl elsewhere. */
export const WithModKey = meta.story({ args: { shortcut: 'mod+k' } })

/** The prefix and the key after it. The prefix is Ctrl+B on every platform. */
export const PrefixKey = meta.story({ args: { shortcut: 'prefix t' } })

/** The prefix on its own, as the navigation shows it. */
export const Prefix = meta.story({ args: { shortcut: 'prefix' } })
