import { saveSetting } from '@/db/settings'
import { useThemeError } from '../stores/theme-error'
import type { Theme } from '../logic/theme'
import { applyTheme } from './apply-theme'

/** The theme in the database, which the page goes back to when saving another one fails. */
let savedTheme: Theme = 'system'
let lastAttempt = 0

/** Called by useApplyTheme whenever the database reports the saved theme. */
export function setSavedTheme(theme: Theme) {
  savedTheme = theme
}

/** Shows the theme at once, then saves it. Resolves to false when it was not saved. */
export async function saveTheme(theme: Theme) {
  const attempt = ++lastAttempt
  useThemeError.setState({ failed: false })
  applyTheme(theme)
  try {
    await saveSetting('theme', theme)
    return true
  } catch (error) {
    console.error('Could not save the theme', error)
    // A newer choice is already on the page and reports its own result.
    if (attempt === lastAttempt) {
      applyTheme(savedTheme)
      useThemeError.setState({ failed: true })
    }
    return false
  }
}
