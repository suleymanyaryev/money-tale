import type { Compilable } from 'kysely'
import { useEffect, useState } from 'react'
import { powerSync } from './database'

/** Runs a query again whenever its tables change, in this tab or another. Undefined until the first result, and without a query. */
export function useLiveQuery<T>(query: Compilable<T> | undefined): T[] | undefined {
  return useLiveAnswer(query).rows
}

/** The rows of the last query stay until the new one is answered. `isCurrent` is false meanwhile. */
export function useLiveAnswer<T>(query: Compilable<T> | undefined) {
  const compiled = query?.compile()
  const sql = compiled?.sql
  const params = JSON.stringify(compiled?.parameters ?? [])
  const [answer, setAnswer] = useState<{ sql: string; params: string; rows: T[] }>()
  // The next query must not start with the rows of the last one.
  if (sql === undefined && answer !== undefined) {
    setAnswer(undefined)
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
        onResult: (result) => setAnswer({ sql, params, rows: result.array as T[] }),
        onError: (error) => console.error('Live query failed', error),
      },
      { signal: stop.signal },
    )
    return () => stop.abort()
  }, [sql, params])

  return { rows: answer?.rows, isCurrent: answer?.sql === sql && answer?.params === params }
}
