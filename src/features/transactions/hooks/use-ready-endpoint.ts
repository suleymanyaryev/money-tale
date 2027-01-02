import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { readEndpoint, scanningEndpointQuery } from '@/db/scanning-endpoint'
import { useLiveQuery } from '@/db/use-live-query'
import { isReadyToScan } from '@/shared/receipt-reading/scanning-endpoint'
import { showMessage } from '@/shared/undo/undo-store'
import { noEndpointReason } from '../logic/no-endpoint'

/** Whether a scan can start. Undefined until the database has answered. */
export function useCanScan() {
  const rows = useLiveQuery(scanningEndpointQuery)
  return rows && isReadyToScan(readEndpoint(rows[0]?.value))
}

/**
 * Does `work`, or says that no scanning endpoint is ready and offers Settings. Undefined until the
 * database has answered.
 */
export function useReadyEndpoint() {
  const navigate = useNavigate()
  const canScan = useCanScan()
  // The commands made from it are registered in an effect.
  return useMemo(
    () =>
      canScan === undefined
        ? undefined
        : (work: () => void) =>
            canScan
              ? work()
              : showMessage(noEndpointReason, () => navigate({ to: '/settings' }), 'Open Settings'),
    [canScan, navigate],
  )
}
