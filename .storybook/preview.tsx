import { definePreview } from '@storybook/react-vite'
import addonA11y from '@storybook/addon-a11y'
import { sb } from 'storybook/test'
import { setTabProfile } from '../src/shared/profile/tab-profile'
import '../src/styles.css'

// The database module loads only in a tab with an open profile, and many components import it.
setTabProfile({ id: 'story', file: 'story.db' })

// A story has no database. One that shows live rows gives them with `mocked(useLiveQuery)`.
// @ts-expect-error Storybook finds the file only by its path with the extension.
sb.mock(import('../src/db/use-live-query.ts'))
// The change form gets its refusals from the database.
// @ts-expect-error As above.
sb.mock(import('../src/db/many-transactions.ts'))

export default definePreview({
  addons: [addonA11y()],
  initialGlobals: { theme: import.meta.env.STORYBOOK_THEME ?? 'light' },
  // The switch sets data-theme on the html element, as applyTheme in src/features/theme/utils/apply-theme.ts does.
  globalTypes: {
    theme: {
      description: 'Theme',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
        ],
      },
    },
  },
  decorators: [
    (Story, { globals }) => {
      document.documentElement.dataset.theme = globals.theme as string
      return <Story />
    },
  ],
  parameters: {
    layout: 'centered',
    // Accessibility problems fail the story tests (pnpm test:stories).
    a11y: { test: 'error' },
  },
})
