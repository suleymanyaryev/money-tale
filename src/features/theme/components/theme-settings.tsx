import { useThemeChoice } from '../hooks/use-theme'
import { themes, type Theme } from '../logic/theme'

const themeNames: Record<Theme, string> = { system: 'Follow system', light: 'Light', dark: 'Dark' }

export function ThemeSettings() {
  const { theme, saving, choose } = useThemeChoice()

  return (
    <fieldset aria-busy={saving}>
      <legend className="mb-2 font-semibold">Theme</legend>
      <div className="flex flex-wrap gap-2">
        {themes.map((option) => (
          <label
            key={option}
            className="flex min-h-11 items-center gap-2 rounded-ui border border-field bg-surface px-3 has-checked:border-accent has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-accent lg:min-h-9"
          >
            <input
              type="radio"
              name="theme"
              className="accent-(--color-action) outline-none"
              checked={theme === option}
              onChange={() => void choose(option)}
            />
            {themeNames[option]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
