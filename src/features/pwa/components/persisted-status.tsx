import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'
import { requestPersistentStorage } from '../utils/storage'

export function PersistedStatus({ persisted }: { persisted: boolean | undefined }) {
  if (persisted === undefined) {
    return 'Checking…'
  }
  if (persisted) {
    return <span className="text-good">Yes</span>
  }
  return (
    <span className="flex flex-wrap items-center gap-3">
      <span className="text-caution">No, the browser may clear it</span>
      <Button onClick={() => void requestPersistentStorage()}>
        Ask again <KeyPill command="ask-storage" />
      </Button>
    </span>
  )
}
