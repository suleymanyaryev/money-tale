export const themes = ['system', 'light', 'dark'] as const
export type Theme = (typeof themes)[number]

export const isTheme = (value: unknown): value is Theme => themes.includes(value as Theme)

const barColor = { light: '#FFFBF2', dark: '#1C1A1E' }

/** Shows the theme now and remembers it for the next first paint (see index.html). */
export function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'system') delete root.dataset.theme
  else root.dataset.theme = theme

  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const own = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = barColor[theme === 'system' ? own : theme]
  }
  try {
    localStorage.setItem('theme', theme)
  } catch {
    // Only the first paint depends on this.
  }
}
