import { useId } from 'react'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import { useThemeChoice } from '../hooks/use-theme'
import { themes, type Theme } from '../logic/theme'

const themeNames: Record<Theme, string> = { system: 'Follow system', light: 'Light', dark: 'Dark' }

export function ThemeSettings() {
  const { theme, saving, choose } = useThemeChoice()
  const nameId = useId()

  return (
    <SettingGroup title="Appearance">
      <SettingRow name={<span id={nameId}>Theme</span>}>
        <span
          role="group"
          aria-labelledby={nameId}
          aria-busy={saving}
          className="flex flex-wrap gap-2"
        >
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
        </span>
      </SettingRow>
    </SettingGroup>
  )
}
