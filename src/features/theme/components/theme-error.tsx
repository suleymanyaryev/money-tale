import { Button } from '@/shared/ui/button'
import { useThemeError } from '../stores/theme-error'

export function ThemeError() {
  const failed = useThemeError((state) => state.failed)
  if (!failed) {
    return null
  }
  return (
    <div
      role="alert"
      className="fixed inset-x-4 top-4 z-30 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-field bg-surface p-3 shadow-lg"
    >
      <p className="flex-1">The theme could not be saved, so it was changed back.</p>
      <Button onClick={() => useThemeError.setState({ failed: false })}>Close</Button>
    </div>
  )
}
