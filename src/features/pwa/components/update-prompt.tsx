import { useMemo, useState } from 'react'
import { useCommands } from '@/shared/commands/commands'
import { Button } from '@/shared/ui/button'
import { usePwa } from '../stores/pwa'
import { applyUpdate } from '../utils/update'

export function UpdatePrompt() {
  const update = usePwa((state) => state.update)
  const [dismissed, setDismissed] = useState<typeof update>('none')

  useCommands(
    useMemo(
      () =>
        update === 'none'
          ? []
          : [{ id: 'update', title: 'Update Money Tale now', run: applyUpdate }],
      [update],
    ),
  )

  if (update === 'none' || update === dismissed) {
    return null
  }
  return (
    <div
      role="status"
      className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-field bg-surface p-3 shadow-lg"
    >
      <p className="min-w-40 flex-1">
        {update === 'waiting'
          ? 'A new version is ready.'
          : 'Money Tale was updated in another tab. Reload this one to match.'}
      </p>
      <Button onClick={() => setDismissed(update)}>Later</Button>
      <Button primary onClick={applyUpdate}>
        {update === 'waiting' ? 'Update and reload' : 'Reload'}
      </Button>
    </div>
  )
}
