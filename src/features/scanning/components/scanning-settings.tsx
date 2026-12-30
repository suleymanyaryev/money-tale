import { useMemo, useState } from 'react'
import { readEndpoint, scanningEndpointQuery } from '@/db/scanning-endpoint'
import { useLiveQuery } from '@/db/use-live-query'
import { SettingGroup } from '@/shared/ui/setting-group'
import { useEndpointTests } from '../hooks/use-endpoint-tests'
import { EndpointDialog } from './endpoint-dialog'
import { EndpointRow } from './endpoint-row'

export function ScanningSettings() {
  const rows = useLiveQuery(scanningEndpointQuery)
  const endpoint = useMemo(() => rows && readEndpoint(rows[0]?.value), [rows])
  const [isOpen, setIsOpen] = useState(false)
  const tests = useEndpointTests(endpoint, isOpen)

  return (
    <SettingGroup title="Receipt scanning">
      <EndpointRow endpoint={endpoint} onOpen={() => setIsOpen(true)} />
      {endpoint && isOpen && (
        <EndpointDialog endpoint={endpoint} tests={tests} onClose={() => setIsOpen(false)} />
      )}
    </SettingGroup>
  )
}
