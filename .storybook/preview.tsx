import { definePreview } from '@storybook/react-vite'
import addonA11y from '@storybook/addon-a11y'
import '../src/styles.css'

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
