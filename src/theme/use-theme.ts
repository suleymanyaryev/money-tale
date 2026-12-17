import { useEffect } from 'react'
import { saveSetting, settingQuery } from '@/db/settings'
import { useLiveQuery } from '@/db/use-live-query'
import { applyTheme, isTheme, type Theme } from './theme'

export function saveTheme(theme: Theme) {
  applyTheme(theme)
  return saveSetting('theme', theme)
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
    if (theme) applyTheme(theme)
  }, [theme])
}
