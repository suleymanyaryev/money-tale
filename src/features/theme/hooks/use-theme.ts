import { useEffect, useState } from 'react'
import { settingQuery } from '@/db/settings'
import { useLiveQuery } from '@/db/use-live-query'
import { isTheme, type Theme } from '../logic/theme'
import { applyTheme } from '../utils/apply-theme'
import { saveTheme, setSavedTheme } from '../utils/save-theme'

export function useTheme(): Theme | undefined {
  const rows = useLiveQuery(settingQuery('theme'))
  if (!rows) {
    return undefined
  }
  const value = rows[0]?.value
  return isTheme(value) ? value : 'system'
}

/** Keeps the page in step with the saved theme, including changes made in another tab. */
export function useApplyTheme() {
  const theme = useTheme()
  useEffect(() => {
    if (!theme) {
      return
    }
    setSavedTheme(theme)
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
    if (!stored) {
      setChosen((current) => (current === choice ? undefined : current))
    }
  }
  return { theme: saving ? chosen.theme : saved, saving, choose }
}
