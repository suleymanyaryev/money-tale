import type { Compilable } from 'kysely'
import { useEffect, useState } from 'react'
import { powerSync } from './database'

/** Runs a query again whenever its tables change, in this tab or another. Undefined until the first result. */
export function useLiveQuery<T>(query: Compilable<T>): T[] | undefined {
  const { sql, parameters } = query.compile()
  const params = JSON.stringify(parameters)
  const [rows, setRows] = useState<T[]>()

  useEffect(() => {
    const stop = new AbortController()
    powerSync.watch(
      sql,
      JSON.parse(params),
      {
        onResult: (result) => setRows((result.rows?._array ?? []) as T[]),
        onError: (error) => console.error('Live query failed', error),
      },
      { signal: stop.signal },
    )
    return () => stop.abort()
  }, [sql, params])

  return rows
}
