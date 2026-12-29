import { useCommands, type Command } from '@/shared/commands/commands'
import { saveTheme } from './utils/save-theme'

const commands: Command[] = [
  { id: 'theme-light', title: 'Use light theme', run: () => void saveTheme('light') },
  { id: 'theme-dark', title: 'Use dark theme', run: () => void saveTheme('dark') },
  { id: 'theme-system', title: 'Follow system theme', run: () => void saveTheme('system') },
]

/** Mounted by the app shell, so the palette lists them on every page. */
export function useThemeCommands() {
  useCommands(commands)
}
