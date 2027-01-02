import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { readEndpoint, scanningEndpointQuery } from '@/db/scanning-endpoint'
import { useLiveQuery } from '@/db/use-live-query'
import { isReadyToScan } from '@/shared/receipt-reading/scanning-endpoint'
import { showMessage } from '@/shared/undo/undo-store'
import { noEndpointReason } from '../logic/no-endpoint'

/**
 * Does `work`, or says that no scanning endpoint is ready and offers Settings. Undefined until the
 * database has answered.
 */
export function useReadyEndpoint() {
  const navigate = useNavigate()
  const rows = useLiveQuery(scanningEndpointQuery)
  const isRead = rows !== undefined
  const value = rows?.[0]?.value
  // The commands made from it are registered in an effect.
  return useMemo(() => {
    if (!isRead) {
      return undefined
    }
    const endpoint = readEndpoint(value)
    return (work: () => void) =>
      isReadyToScan(endpoint)
        ? work()
        : showMessage(noEndpointReason, () => navigate({ to: '/settings' }), 'Open Settings')
  }, [isRead, navigate, value])
}

/** Whether a scan can start. False until the database has answered. */
export function useCanScan() {
  const rows = useLiveQuery(scanningEndpointQuery)
  return rows !== undefined && isReadyToScan(readEndpoint(rows[0]?.value))
}
