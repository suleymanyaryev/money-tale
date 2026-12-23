import type { Compilable } from 'kysely'
import { useEffect, useState } from 'react'
import { powerSync } from './database'

/** Runs a query again whenever its tables change, in this tab or another. Undefined until the first result, and without a query. */
export function useLiveQuery<T>(query: Compilable<T> | undefined): T[] | undefined {
  const compiled = query?.compile()
  const sql = compiled?.sql
  const params = JSON.stringify(compiled?.parameters ?? [])
  const [rows, setRows] = useState<T[]>()
  // The next query must not start with the rows of the last one.
  if (sql === undefined && rows !== undefined) {
    setRows(undefined)
  }

  useEffect(() => {
    if (sql === undefined) {
      return
    }
    const stop = new AbortController()
    powerSync.watch(
      sql,
      JSON.parse(params) as unknown[],
      {
        onResult: (result) => setRows(result.array as T[]),
        onError: (error) => console.error('Live query failed', error),
      },
      { signal: stop.signal },
    )
    return () => stop.abort()
  }, [sql, params])

  return rows
}
