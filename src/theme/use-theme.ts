import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { saveSetting, settingQuery } from '@/db/settings'
import { useLiveQuery } from '@/db/use-live-query'
import { applyTheme, isTheme, type Theme } from './theme'

/** Whether the last chosen theme could not be saved. Shown by ThemeError. */
export const useThemeError = create<{ failed: boolean }>(() => ({ failed: false }))

/** The theme in the database, which the page goes back to when saving another one fails. */
let savedTheme: Theme = 'system'
let lastAttempt = 0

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

export function useTheme(): Theme | undefined {
  const rows = useLiveQuery(settingQuery('theme'))
  if (!rows) return undefined
  const value = rows[0]?.value
  return isTheme(value) ? value : 'system'
}

/** Keeps the page in step with the saved theme, including changes made in another tab. */
export function useApplyTheme() {
  const theme = useTheme()
  useEffect(() => {
    if (!theme) return
    savedTheme = theme
    applyTheme(theme)
  }, [theme])
}

/** The theme to show as selected: the choice at once, until the database reports a change or saving fails. */
export function useThemeChoice() {
  const saved = useTheme()
  const [chosen, setChosen] = useState<{ theme: Theme; replaces: Theme | undefined }>()
  const saving = chosen !== undefined && chosen.replaces === saved

  const choose = async (theme: Theme) => {
    const choice = { theme, replaces: saved }
    setChosen(choice)
    const stored = await saveTheme(theme)
    if (!stored) setChosen((current) => (current === choice ? undefined : current))
  }
  return { theme: saving ? chosen.theme : saved, saving, choose }
}
