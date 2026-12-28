import { saveSetting } from '@/db/settings'
import { attempt } from '@/shared/undo/undo-actions'
import type { Theme } from '../logic/theme'
import { applyTheme } from './apply-theme'

/** The theme in the database, which the page goes back to when saving another one fails. */
let savedTheme: Theme = 'system'
let lastChoice = 0

/** Called by useApplyTheme whenever the database reports the saved theme. */
export function setSavedTheme(theme: Theme) {
  savedTheme = theme
}

/** Shows the theme at once, then saves it. Resolves to false when it was not saved. */
export async function saveTheme(theme: Theme) {
  const choice = ++lastChoice
  applyTheme(theme)
  let saved = false
  await attempt('Could not save the theme', async () => {
    await saveSetting('theme', theme)
    saved = true
  })
  // A newer choice is already on the page.
  if (!saved && choice === lastChoice) {
    applyTheme(savedTheme)
  }
  return saved
}
