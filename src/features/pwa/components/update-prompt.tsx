import { useState } from 'react'
import { Button } from '@/shared/ui/button'
import { MessageBox } from '@/shared/ui/message-box'
import { usePwa } from '../stores/pwa'
import { applyUpdate } from '../utils/update'

export function UpdatePrompt() {
  const update = usePwa((state) => state.update)
  const [dismissed, setDismissed] = useState<typeof update>('none')

  if (update === 'none' || update === dismissed) {
    return null
  }
  return (
    <MessageBox role="status" className="flex-wrap">
      <p className="min-w-40 flex-1">
        {update === 'waiting'
          ? 'A new version is ready.'
          : 'Money Tale was updated in another tab. Reload this one to match.'}
      </p>
      <Button onClick={() => setDismissed(update)}>Later</Button>
      <Button primary onClick={applyUpdate}>
        {update === 'waiting' ? 'Update and reload' : 'Reload'}
      </Button>
    </MessageBox>
  )
}
