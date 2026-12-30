import type { SavedEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { SettingRow } from '@/shared/ui/setting-row'
import { endpointWords } from '../logic/endpoint-words'

const toneClasses = {
  none: 'text-muted',
  waiting: 'text-caution',
  failed: 'font-semibold text-danger',
  ready: 'font-semibold text-good',
}

interface EndpointRowProps {
  /** Missing until the database has answered. */
  endpoint: SavedEndpoint | undefined
  onOpen: () => void
}

export function EndpointRow({ endpoint, onOpen }: EndpointRowProps) {
  const words = endpoint && endpointWords(endpoint)
  return (
    <SettingRow name="Scanning endpoint">
      {/* As high as the button from the start, so that the page does not move when it comes. */}
      <span className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 lg:min-h-8">
        {words && (
          <>
            <span role="status" className="min-w-0 flex-1 wrap-anywhere">
              <span className={cn(toneClasses[words.tone])}>{words.state}</span>
              {words.detail && (words.tone === 'failed' ? ': ' : ' · ')}
              {words.detail}
            </span>
            <Button onClick={onOpen}>{words.tone === 'none' ? 'Set up' : 'Change'}</Button>
          </>
        )}
      </span>
    </SettingRow>
  )
}
